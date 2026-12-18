import { LanguageSwitcherComponent } from '../../shared/components/language-switcher';
import { TranslatePipe } from '../../core/config/locale';
import { Component, computed, inject, signal, DestroyRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { UserStore } from '../users/store';
import { ActivatedRoute } from '@angular/router';
import { CentreStore } from '../centres/store';
import { roster } from './roster';

interface Entry {
  status: string;
  start: string;
  end: string;
  source: string;
  remark: string;
  employee?: Employee;
  history: string[];
}
interface Employee {
  id: string;
  name: string;
  role: string;
  centre: string;
  region: string;
}
type Ledger = Record<string, Entry>;
const blank = (): Entry => ({
  status: 'Unmarked',
  start: '',
  end: '',
  source: '',
  remark: '',
  history: [],
});
const dayOf = (date: Date) => date.toLocaleDateString('sv-SE');
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

@Component({
  standalone: true,
  imports: [LanguageSwitcherComponent, TranslatePipe, FormsModule],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
})
export class AttendanceComponent {
  readonly auth = inject(AuthService);
  readonly centreDirectory=inject(CentreStore);
  private readonly initialCentreId=inject(ActivatedRoute).snapshot.queryParamMap.get('centre');
  readonly directory = inject(UserStore);
  readonly admin = computed(() => this.auth.userRole() === 'Super Admin');
  readonly now = signal(new Date());
  readonly today = computed(() => dayOf(this.now()));
  readonly statuses = [
    'Present',
    'Absent',
    'Half Day',
    'Late',
    'On Leave',
    'Work From Home',
    'Regularized',
  ];
  readonly entries = signal<Ledger>(this.load());
  readonly selfId = computed(() => {
    const user = this.auth.currentUser();
    if (!user || user.mobile === '9876543210') return 'USR-1042';
    return 'self-' + user.mobile;
  });
  readonly employees = computed(() => {
    const regions = Object.fromEntries(this.centreDirectory.centres().map(centre=>[centre.name,centre.region]));
    const staff: Employee[] = this.directory
      .users()
      .map((u) => ({ ...u, region: regions[u.centre] || 'HQ' }));
    for (const person of roster) {
      if (!staff.some((u) => u.name === person.name))
        staff.push({ ...person, role: 'Field Supervisor', region: regions[person.centre] });
    }
    for (const entry of Object.values(this.entries())) {
      if (entry.employee && !staff.some((person) => person.id === entry.employee!.id))
        staff.push(entry.employee);
    }
    const user = this.auth.currentUser();
    if (user && !staff.some((u) => u.id === this.selfId()))
      staff.push({ ...user, id: this.selfId(), region: regions[user.centre] || 'HQ' });
    return staff;
  });
  readonly periods = computed(() => {
    const today = this.today();
    const yesterday = new Date(today + 'T12:00:00');
    yesterday.setDate(yesterday.getDate() - 1);
    return [
      { label: 'Today', from: today, to: today },
      { label: 'Yesterday', from: dayOf(yesterday), to: dayOf(yesterday) },
      { label: 'This month', from: today.slice(0, 7) + '-01', to: today },
    ];
  });
  setPeriod(from: string, to: string) {
    this.from = from;
    this.to = to;
    this.selected.clear();
  }
  from = this.today();
  to = this.today();
  search = '';
  status = '';
  role = '';
  centre = this.centreDirectory.centres().find(c=>c.id===this.initialCentreId)?.name || '';
  region = '';
  selected = new Set<string>();
  targets: string[] = [];
  editStatus = 'Present';
  start = '';
  end = '';
  remark = '';
  notice = '';
  error = '';
  constructor() {
    const timer = setInterval(() => this.now.set(new Date()), 15000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
  private load(): Ledger {
    const saved: Ledger = JSON.parse(localStorage.getItem('suvidha.register.v2') || '{}');
    const dates = new Set([
      '2026-12-16',
      ...Object.keys(localStorage)
        .filter((k) => k.startsWith('suvidha.attendance.'))
        .map((k) => k.slice(-10)),
    ]);
    for (const date of dates) {
      const marks = JSON.parse(localStorage.getItem('suvidha.attendance.' + date) || 'null');
      for (const person of roster) {
        const id = person.id === 'ATT-01' ? 'USR-1043' : person.id;
        const key = date + '/' + id;
        const status = marks ? marks[person.id] : person.status;
        if (!saved[key] && status)
          saved[key] = {
            ...blank(),
            status: status === 'Leave' ? 'On Leave' : status,
            source: 'Register',
          };
      }
    }
    return saved;
  }
  get current() {
    return this.entries()[this.today() + '/' + this.selfId()] || blank();
  }
  get month() {
    return Object.entries(this.entries())
      .filter(
        ([key]) => key.startsWith(this.today().slice(0, 7)) && key.endsWith('/' + this.selfId()),
      )
      .map(([, v]) => v);
  }
  count(status: string) {
    return this.month.filter((e) => e.status === status).length;
  }
  hours(e: Entry) {
    if (!e.start || !e.end) return 0;
    return Math.max(0, minutes(e.end) - minutes(e.start)) / 60;
  }
  get monthlyHours() {
    return this.month.reduce((sum, e) => sum + this.hours(e), 0).toFixed(1);
  }
  get elapsed() {
    const entry = this.current;
    if (!entry.start) return '0.0';
    const end = entry.end || this.now().toTimeString().slice(0, 5);
    return this.hours({ ...entry, end }).toFixed(1);
  }
  get rows() {
    const dates = new Set(Object.keys(this.entries()).map((k) => k.slice(0, 10)));
    dates.add(this.today());
    if (this.from && this.from <= this.today()) dates.add(this.from);
    const rows = [];
    for (const date of [...dates].sort().reverse()) {
      if ((this.from && date < this.from) || (this.to && date > this.to)) continue;
      for (const employee of this.employees()) {
        const key = date + '/' + employee.id;
        const stored = this.entries()[key];
        if (!this.admin() && (employee.id !== this.selfId() || (!stored && date !== this.today())))
          continue;
        if (!stored && date !== this.from && date !== this.today()) continue;
        const entry = stored || blank();
        if (this.status && this.status !== entry.status) continue;
        if (
          this.admin() &&
          ((this.role && this.role !== employee.role) ||
            (this.centre && this.centre !== employee.centre) ||
            (this.region && this.region !== employee.region))
        )
          continue;
        if (
          ![employee.name, employee.id, date, entry.status, entry.remark]
            .join(' ')
            .toLowerCase()
            .includes(this.search.trim().toLowerCase())
        )
          continue;
        rows.push({ key, date, employee, entry });
      }
    }
    return rows;
  }
  options(field: 'role' | 'centre' | 'region') {
    return [...new Set(this.employees().map((e) => e[field]))];
  }
  commit(changes: Ledger) {
    const persisted: Ledger = JSON.parse(localStorage.getItem('suvidha.register.v2') || '{}');
    const next = { ...this.entries(), ...persisted, ...changes };
    try {
      localStorage.setItem('suvidha.register.v2', JSON.stringify(next));
    } catch {
      this.error = 'Unable to save on this device';
      return false;
    }
    this.entries.set(next);
    this.notice = 'Attendance saved';
    return true;
  }
  selfMark() {
    this.now.set(new Date());
    const e = this.current;
    if (this.admin() || e.end || e.source === 'Admin') return;
    const time = this.now().toTimeString().slice(0, 5);
    const next = {
      ...e,
      status: 'Present',
      source: 'Self',
      employee: this.employees().find((person) => person.id === this.selfId()),
      history: [...e.history, this.now().toLocaleString() + ' · Self · ' + time],
    };
    if (e.start) next.end = time;
    else next.start = time;
    this.commit({ [this.today() + '/' + this.selfId()]: next });
  }
  open(dialog: HTMLDialogElement, keys: string[]) {
    if (!this.admin() || !keys.length) return;
    this.targets = keys;
    this.error = '';
    this.remark = '';
    this.start = '';
    this.end = '';
    this.editStatus = 'Present';
    if (keys.length === 1) {
      const e = this.entries()[keys[0]];
      if (e) {
        this.start = e.start;
        this.end = e.end;
        if (this.statuses.includes(e.status)) this.editStatus = e.status;
      }
    }
    dialog.showModal();
  }
  selectVisible(checked: boolean) {
    for (const row of this.rows) {
      if (checked) this.selected.add(row.key);
      else this.selected.delete(row.key);
    }
  }
  get visibleSelection() {
    return this.rows.filter((r) => this.selected.has(r.key)).map((r) => r.key);
  }
  save(dialog: HTMLDialogElement) {
    if (
      !this.admin() ||
      !this.remark.trim() ||
      this.targets.some((key) => key.slice(0, 10) > this.today())
    )
      return;
    if (this.end && (!this.start || this.end < this.start)) {
      this.error = 'Check the time range';
      return;
    }
    const changes: Ledger = {};
    for (const key of this.targets) {
      const old = this.entries()[key] || blank();
      const next = { ...old, status: this.editStatus, source: 'Admin', remark: this.remark.trim() };
      if (this.targets.length === 1) {
        next.start = this.start;
        next.end = this.end;
      }
      if (this.editStatus === 'Absent' || this.editStatus === 'On Leave') {
        next.start = '';
        next.end = '';
      }
      next.history = [
        ...old.history,
        [
          new Date().toLocaleString(),
          this.auth.currentUser()?.name,
          next.status,
          next.start,
          next.end,
          next.remark,
        ]
          .filter(Boolean)
          .join(' · '),
      ];
      changes[key] = next;
    }
    if (this.commit(changes)) {
      this.selected.clear();
      dialog.close();
    }
  }
  get centreSummary() {
    const centres = new Map<string,{centre:string, records:number, marked:number, present:number, hours:number}>();
    for(const {employee,entry} of this.rows){
      const group=centres.get(employee.centre) || {centre:employee.centre, records:0, marked:0, present:0,hours:0};
      group.records++;
      if(entry.status!=='Unmarked') group.marked++;
      if(entry.status==='Present') group.present++;
      group.hours+=this.hours(entry);
      centres.set(employee.centre,group);
    }
    return [...centres.values()].sort((a,b)=>a.centre.localeCompare(b.centre));
  }

  downloadSummary(){
    const values=[['Centre','Register rows','Marked','Present','Recorded hours'],...this.centreSummary.map(group=>[group.centre,String(group.records),String(group.marked),String(group.present),group.hours.toFixed(2)])];
    this.exportRows(values,'attendance-summary.csv');
  }

  download() {
    const values = [
      ['Date', 'ID', 'Name', 'Centre', 'Status', 'Check In', 'Check Out'],
      ...this.rows.map((r) => [
        r.date,
        r.employee.id,
        r.employee.name,
        r.employee.centre,
        r.entry.status,
        r.entry.start,
        r.entry.end,
      ]),
    ];
    this.exportRows(values,'attendance.csv');
  }
  private exportRows(values:string[][],filename:string) {
    const csv = values
      .map((row) => row.map((v) => '"' + v.replaceAll('"', '""') + '"').join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
}
