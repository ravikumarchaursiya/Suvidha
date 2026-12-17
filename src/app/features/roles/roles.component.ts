import { LanguageSwitcherComponent } from '../../shared/components/language-switcher';
import { LocaleService, TranslatePipe } from '../../core/config/locale';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ALL_ROLES, NAV_ITEMS } from '../../core/config/navigation.config';
import { UserStore } from '../users/store';

interface Profile {
  name: string;
  description: string;
  grants: string[];
  system: boolean;
}
const actions = ['View', 'Create', 'Edit', 'Override', 'Export'];
@Component({
  standalone: true,
  imports: [LanguageSwitcherComponent, TranslatePipe, FormsModule],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent {
  private readonly locale = inject(LocaleService);
  query = '';
  changesOnly = false;
  get changes() {
    return [...new Set([...this.current.grants, ...this.draft])].filter((key) => this.changed(key));
  }
  changed(key: string) {
    return this.draft.has(key) !== this.current.grants.includes(key);
  }
  get visibleModules() {
    const query = this.query.trim().toLowerCase();
    return this.modules.filter((module) => {
      if (
        ![module, this.locale.translate(module)].some((name) => name.toLowerCase().includes(query))
      )
        return false;
      return (
        !this.changesOnly ||
        this.allowed(module).some((action) => this.changed(module + '/' + action))
      );
    });
  }
  rowComplete(module: string) {
    return this.allowed(module).every((action) => this.draft.has(module + '/' + action));
  }
  resetFilters() {
    this.query = '';
    this.changesOnly = false;
  }
  readonly users = inject(UserStore);
  readonly actions = actions;
  readonly modules = NAV_ITEMS.map((item) => item.label);
  readonly supported: Record<string, string[]> = {
    Dashboard: ['View'],
    'Manage Users': ['View', 'Create', 'Edit'],
    'Manage Roles': ['View', 'Create', 'Edit'],
    Attendance: ['View', 'Create', 'Edit', 'Override', 'Export'],
    'Manage Centres': ['View', 'Create'],
  };
  profiles: Profile[] =
    JSON.parse(localStorage.getItem('suvidha.profiles') || 'null') ||
    ALL_ROLES.map((name) => ({
      name,
      system: true,
      description: {
        'Super Admin': 'Full access',
        'Centre Manager': 'Centre operations',
        'Field Supervisor': 'Daily operations',
        Viewer: 'Read only',
      }[name],
      grants: this.modules.flatMap((module) => {
        const allowed = this.allowed(module);
        if (name === 'Super Admin') return allowed.map((a) => module + '/' + a);
        const item = NAV_ITEMS.find((i) => i.label === module);
        if (item && !item.roles.includes(name)) return [];
        if (!item && name !== 'Centre Manager') return [];
        return allowed
          .filter(
            (a) => ['View', 'Export'].includes(a) || (module === 'Attendance' && a === 'Create'),
          )
          .map((a) => module + '/' + a);
      }),
    }));
  current = this.profiles[0];
  draft = new Set(this.current.grants);
  notice = '';
  error = '';
  name = '';
  description = '';
  mode = '';
  get locked() {
    return this.current.name === 'Super Admin';
  }
  get dirty() {
    return (
      this.current.grants.length !== this.draft.size ||
      this.current.grants.some((g) => !this.draft.has(g))
    );
  }
  allowed(module: string) {
    return this.supported[module] || ['View', 'Export'];
  }
  comparisonName = '';
  memberQuery = '';

  openComparison(dialog: HTMLDialogElement) {
    const other = this.profiles.find((profile) => profile !== this.current);
    if (!other) return;
    this.comparisonName = other.name;
    dialog.showModal();
  }

  get differences() {
    const other = this.profiles.find((profile) => profile.name === this.comparisonName);
    if (!other) return [];
    const differences = [];
    for (const module of this.modules) {
      for (const action of this.allowed(module)) {
        const key = module + '/' + action;
        const current = this.draft.has(key);
        const compared = other.grants.includes(key);
        if (current !== compared) differences.push({ module, action, current });
      }
    }
    return differences;
  }

  get matchingMembers() {
    const query = this.memberQuery.trim().toLowerCase();
    return this.users
      .users()
      .filter(
        (user) =>
          user.role === this.current.name &&
          [user.name, user.email, user.centre, user.id].join(' ').toLowerCase().includes(query),
      );
  }

  count(name: string) {
    return this.users.users().filter((u) => u.role === name).length;
  }
  select(p: Profile) {
    if (this.dirty) return;
    this.resetFilters();
    this.current = p;
    this.draft = new Set(p.grants);
    this.notice = '';
  }
  toggle(keys: string[]) {
    if (this.locked) return;
    const remove = keys.every((k) => this.draft.has(k));
    for (const k of keys) {
      if (remove) this.draft.delete(k);
      else this.draft.add(k);
    }
    this.notice = '';
  }
  row(m: string) {
    this.toggle(this.allowed(m).map((a) => m + '/' + a));
  }
  column(a: string) {
    this.toggle(
      this.visibleModules.filter((m) => this.allowed(m).includes(a)).map((m) => m + '/' + a),
    );
  }
  preset(name: string) {
    if (this.locked) return;
    this.draft = new Set(
      this.modules.flatMap((m) =>
        this.allowed(m)
          .filter(
            (a) =>
              name === 'Full access' ||
              a === 'View' ||
              (a === 'Export' && name === 'Read and export'),
          )
          .map((a) => m + '/' + a),
      ),
    );
  }
  discard() {
    this.draft = new Set(this.current.grants);
    this.changesOnly = false;
    this.notice = 'Changes discarded';
  }
  persist(next: Profile[], selected: string) {
    try {
      localStorage.setItem('suvidha.profiles', JSON.stringify(next));
    } catch {
      this.error = 'Unable to save on this device';
      return false;
    }
    this.changesOnly = false;
    this.profiles = next;
    this.current = next.find((p) => p.name === selected)!;
    this.draft = new Set(this.current.grants);
    this.notice = 'Changes saved';
    this.error = '';
    return true;
  }
  save() {
    if (!this.locked)
      this.persist(
        this.profiles.map((p) => (p === this.current ? { ...p, grants: [...this.draft] } : p)),
        this.current.name,
      );
  }
  edit(mode: string, dialog: HTMLDialogElement) {
    this.mode = mode;
    this.error = '';
    this.name = '';
    this.description = '';
    if (mode === 'Duplicate role') this.description = this.current.description;
    if (mode === 'Edit details') {
      this.name = this.current.name;
      this.description = this.current.description;
    }
    dialog.showModal();
  }
  submit(dialog: HTMLDialogElement) {
    const name = this.name.trim();
    if (!name) return;
    if (this.mode === 'Edit details') {
      if (
        this.persist(
          this.profiles.map((p) =>
            p === this.current ? { ...p, description: this.description } : p,
          ),
          this.current.name,
        )
      )
        dialog.close();
      return;
    }
    if (this.profiles.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      this.error = 'Name already exists';
      return;
    }
    const grants = this.mode === 'Duplicate role' ? [...this.current.grants] : [];
    if (
      this.persist(
        [...this.profiles, { name, description: this.description, grants, system: false }],
        name,
      )
    )
      dialog.close();
  }
}
