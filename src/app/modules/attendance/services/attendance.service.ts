import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import {
  AttendanceRecord,
  AttendanceReportFilter,
  AttendanceStatus,
  CalendarDayCell,
  CalendarDotColor,
  MonthlyKpiSummary,
  RegularizationRequest,
  StaffMember,
  ToastMessage,
  WorkMode,
} from '../models/attendance.model';

const STORAGE_RECORDS_KEY = 'suvidha_attendance_records_v1';
const STORAGE_REG_KEY = 'suvidha_attendance_regularizations_v1';
const API_BASE = '/api/attendance';

function formatDateYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTimeHm(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function computeMinutesBetween(checkIn: string | null, checkOut: string | null): number {
  if (!checkIn || !checkOut) {
    return 0;
  }
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  if (Number.isNaN(inH) || Number.isNaN(inM) || Number.isNaN(outH) || Number.isNaN(outM)) {
    return 0;
  }
  const total = outH * 60 + outM - (inH * 60 + inM);
  if (total < 0) {
    return 0;
  }
  return total;
}

function formatDurationMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

function escapeCsvCell(value: string): string {
  const needsQuotes =
    value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r');
  if (needsQuotes) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

const DEMO_STAFF: StaffMember[] = [
  {
    id: 'USR-1042',
    name: 'Ananya Sharma',
    initials: 'AS',
    department: 'Administration',
    role: 'Super Admin',
    centre: 'All Centres (HQ)',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'ananya.sharma@suvidha.org',
  },
  {
    id: 'USR-1043',
    name: 'Rohan Deshmukh',
    initials: 'RD',
    department: 'Operations',
    role: 'Centre Manager',
    centre: 'Mumbai Central Hub',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'rohan.d@suvidha.org',
  },
  {
    id: 'USR-1044',
    name: 'Priya Nair',
    initials: 'PN',
    department: 'Water & Energy',
    role: 'Field Supervisor',
    centre: 'Andheri West Centre',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'priya.nair@suvidha.org',
  },
  {
    id: 'USR-1045',
    name: 'Vikram Kulkarni',
    initials: 'VK',
    department: 'Sanitation',
    role: 'Field Supervisor',
    centre: 'Dadar East Hub',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'vikram.k@suvidha.org',
  },
  {
    id: 'USR-1046',
    name: 'Meera Joshi',
    initials: 'MJ',
    department: 'Operations',
    role: 'Centre Manager',
    centre: 'Pune Shivajinagar',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'meera.joshi@suvidha.org',
  },
  {
    id: 'USR-1047',
    name: 'Arjun Patel',
    initials: 'AP',
    department: 'Field Audit',
    role: 'Viewer',
    centre: 'Thane Station Hub',
    shift: 'General Shift • 09:30 – 18:30',
    email: 'arjun.patel@suvidha.org',
  },
  {
    id: 'USR-1048',
    name: 'Sneha Iyer',
    initials: 'SI',
    department: 'Water & Energy',
    role: 'Field Supervisor',
    centre: 'Bandra Kurla Hub',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'sneha.iyer@suvidha.org',
  },
  {
    id: 'USR-1049',
    name: 'Kabir Verma',
    initials: 'KV',
    department: 'Sanitation',
    role: 'Field Supervisor',
    centre: 'Borivali West Centre',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'kabir.verma@suvidha.org',
  },
  {
    id: 'USR-1050',
    name: 'Neha Chavan',
    initials: 'NC',
    department: 'Administration',
    role: 'Centre Manager',
    centre: 'Navi Mumbai Vashi',
    shift: 'Morning Shift • 09:00 – 18:00',
    email: 'neha.chavan@suvidha.org',
  },
  {
    id: 'USR-1051',
    name: 'Siddharth Rao',
    initials: 'SR',
    department: 'Field Audit',
    role: 'Viewer',
    centre: 'Kurla Terminus Hub',
    shift: 'General Shift • 09:30 – 18:30',
    email: 'siddharth.rao@suvidha.org',
  },
];

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  /** Toggle false when backend REST endpoints are live. */
  readonly useMockFallback = signal<boolean>(true);

  readonly staffDirectory = signal<StaffMember[]>(DEMO_STAFF);
  readonly records = signal<AttendanceRecord[]>(this.loadInitialRecords());
  readonly regularizations = signal<RegularizationRequest[]>(this.loadInitialRegularizations());
  readonly toast = signal<ToastMessage | null>(null);
  private toastCounter = 0;

  readonly currentUserId = computed(() => {
    const user = this.auth.currentUser();
    if (!user) {
      return 'USR-1042';
    }
    if (user.id) {
      return user.id;
    }
    return `USR-${user.mobile.slice(-4)}`;
  });

  readonly currentUserName = computed(() => {
    const user = this.auth.currentUser();
    if (user && user.name) {
      return user.name;
    }
    return 'Ananya Sharma';
  });

  readonly currentUserInitials = computed(() => {
    const user = this.auth.currentUser();
    if (user && user.avatarInitials) {
      return user.avatarInitials;
    }
    return 'AS';
  });

  readonly currentUserRole = computed(() => {
    return this.auth.userRole() ?? 'Super Admin';
  });

  readonly isProxyAuthorized = computed(() => {
    const role = this.currentUserRole();
    return role === 'Super Admin' || role === 'Centre Manager';
  });

  readonly todayDateStr = computed(() => formatDateYmd(new Date()));

  readonly todaySelfRecord = computed<AttendanceRecord | null>(() => {
    const uid = this.currentUserId();
    const today = this.todayDateStr();
    const found = this.records().find((r) => r.userId === uid && r.date === today);
    if (found) {
      return found;
    }
    return null;
  });

  readonly pendingRegularizationCount = computed(() => {
    return this.regularizations().filter((req) => req.status === 'Pending').length;
  });

  readonly todayTeamPulse = computed(() => {
    const today = this.todayDateStr();
    const todayRecs = this.records().filter((r) => r.date === today);
    let present = 0;
    let wfh = 0;
    let proxy = 0;
    for (const rec of todayRecs) {
      if (rec.status === 'Present' || rec.status === 'Late') {
        present += 1;
      } else if (rec.status === 'WFH') {
        wfh += 1;
      }
      if (rec.source === 'PROXY') {
        proxy += 1;
      }
    }
    const totalStaff = this.staffDirectory().length;
    const unmarked = Math.max(0, totalStaff - todayRecs.length);
    return { present, wfh, proxy, unmarked, totalStaff };
  });

  readonly departments = computed(() => {
    const set = new Set<string>();
    for (const member of this.staffDirectory()) {
      set.add(member.department);
    }
    return Array.from(set).sort();
  });

  showToast(type: ToastMessage['type'], text: string): void {
    this.toastCounter += 1;
    const id = this.toastCounter;
    this.toast.set({ id, type, text });
    setTimeout(() => {
      const current = this.toast();
      if (current && current.id === id) {
        this.toast.set(null);
      }
    }, 3600);
  }

  dismissToast(): void {
    this.toast.set(null);
  }

  clockIn(workMode: WorkMode, remarks: string): Observable<AttendanceRecord> {
    const now = new Date();
    const today = formatDateYmd(now);
    const timeStr = formatTimeHm(now);
    const uid = this.currentUserId();
    const userName = this.currentUserName();
    const initials = this.currentUserInitials();
    const role = this.currentUserRole();

    let status: AttendanceStatus = 'Present';
    if (workMode === 'WFH') {
      status = 'WFH';
    } else if (now.getHours() > 9 || (now.getHours() === 9 && now.getMinutes() > 30)) {
      status = 'Late';
    }

    const newRecord: AttendanceRecord = {
      id: `ATT-${uid}-${today}`,
      userId: uid,
      userName,
      userInitials: initials,
      department: 'Administration',
      role,
      centre: this.auth.currentUser()?.centre ?? 'All Centres (HQ)',
      date: today,
      status,
      checkIn: timeStr,
      checkOut: null,
      workMode,
      source: 'SELF',
      remarks: remarks.trim(),
      shift: 'Morning Shift • 09:00 – 18:00',
      updatedAt: now.toISOString(),
      totalMinutes: 0,
    };

    if (this.useMockFallback()) {
      this.upsertRecord(newRecord);
      return of(newRecord);
    }

    return this.http.post<AttendanceRecord>(`${API_BASE}/clock-in`, newRecord).pipe(
      tap((saved) => this.upsertRecord(saved)),
      catchError(() => {
        this.upsertRecord(newRecord);
        return of(newRecord);
      }),
    );
  }

  clockOut(remarks: string): Observable<AttendanceRecord | null> {
    const existing = this.todaySelfRecord();
    if (!existing) {
      return of(null);
    }

    const now = new Date();
    const outTime = formatTimeHm(now);
    const totalMinutes = computeMinutesBetween(existing.checkIn, outTime);

    let updatedStatus: AttendanceStatus = existing.status;
    if (totalMinutes > 0 && totalMinutes < 240 && existing.status !== 'WFH') {
      updatedStatus = 'Half Day';
    }

    const mergedRemarks = remarks.trim().length > 0 ? remarks.trim() : existing.remarks;

    const updated: AttendanceRecord = {
      ...existing,
      checkOut: outTime,
      totalMinutes,
      status: updatedStatus,
      remarks: mergedRemarks,
      updatedAt: now.toISOString(),
    };

    if (this.useMockFallback()) {
      this.upsertRecord(updated);
      return of(updated);
    }

    return this.http.post<AttendanceRecord>(`${API_BASE}/clock-out`, updated).pipe(
      tap((saved) => this.upsertRecord(saved)),
      catchError(() => {
        this.upsertRecord(updated);
        return of(updated);
      }),
    );
  }

  markProxySingle(
    staff: StaffMember,
    date: string,
    status: AttendanceStatus,
    auditReason: string,
  ): Observable<AttendanceRecord> {
    const record = this.buildProxyRecord(staff, date, status, auditReason);

    if (this.useMockFallback()) {
      this.upsertRecord(record);
      return of(record);
    }

    return this.http.post<AttendanceRecord>(`${API_BASE}/proxy`, record).pipe(
      tap((saved) => this.upsertRecord(saved)),
      catchError(() => {
        this.upsertRecord(record);
        return of(record);
      }),
    );
  }

  markProxyBulk(
    staffList: StaffMember[],
    date: string,
    status: AttendanceStatus,
    auditReason: string,
  ): Observable<AttendanceRecord[]> {
    const created = staffList.map((staff) => this.buildProxyRecord(staff, date, status, auditReason));

    if (this.useMockFallback()) {
      this.upsertManyRecords(created);
      return of(created);
    }

    return this.http.post<AttendanceRecord[]>(`${API_BASE}/proxy/bulk`, { records: created }).pipe(
      tap((saved) => this.upsertManyRecords(saved)),
      catchError(() => {
        this.upsertManyRecords(created);
        return of(created);
      }),
    );
  }

  submitRegularization(payload: {
    date: string;
    requestedCheckIn: string;
    requestedCheckOut: string;
    reason: string;
  }): Observable<RegularizationRequest> {
    const uid = this.currentUserId();
    const existing = this.records().find((r) => r.userId === uid && r.date === payload.date);
    const currentStatus: AttendanceStatus = existing ? existing.status : 'Absent';

    const request: RegularizationRequest = {
      id: `REG-${Date.now()}`,
      userId: uid,
      userName: this.currentUserName(),
      userInitials: this.currentUserInitials(),
      department: 'Administration',
      date: payload.date,
      currentStatus,
      requestedCheckIn: payload.requestedCheckIn,
      requestedCheckOut: payload.requestedCheckOut,
      reason: payload.reason.trim(),
      status: 'Pending',
      submittedAt: new Date().toISOString(),
    };

    if (this.useMockFallback()) {
      this.regularizations.update((list) => [request, ...list]);
      this.persistRegularizations();
      return of(request);
    }

    return this.http.post<RegularizationRequest>(`${API_BASE}/regularizations`, request).pipe(
      tap((saved) => {
        this.regularizations.update((list) => [saved, ...list]);
        this.persistRegularizations();
      }),
      catchError(() => {
        this.regularizations.update((list) => [request, ...list]);
        this.persistRegularizations();
        return of(request);
      }),
    );
  }

  reviewRegularization(
    requestId: string,
    decision: 'Approved' | 'Rejected',
    comment: string,
  ): Observable<RegularizationRequest | null> {
    const target = this.regularizations().find((r) => r.id === requestId);
    if (!target) {
      return of(null);
    }

    const nowIso = new Date().toISOString();
    const updatedReq: RegularizationRequest = {
      ...target,
      status: decision,
      reviewedBy: this.currentUserName(),
      reviewComment: comment.trim(),
      reviewedAt: nowIso,
    };

    const applyUpdate = () => {
      this.regularizations.update((list) =>
        list.map((item) => (item.id === requestId ? updatedReq : item)),
      );
      this.persistRegularizations();

      if (decision === 'Approved') {
        const staff = this.staffDirectory().find((s) => s.id === target.userId);
        const totalMinutes = computeMinutesBetween(
          target.requestedCheckIn,
          target.requestedCheckOut,
        );
        const approvedRecord: AttendanceRecord = {
          id: `ATT-${target.userId}-${target.date}`,
          userId: target.userId,
          userName: target.userName,
          userInitials: target.userInitials,
          department: target.department,
          role: staff ? staff.role : 'Field Supervisor',
          centre: staff ? staff.centre : 'Mumbai Central Hub',
          date: target.date,
          status: 'Present',
          checkIn: target.requestedCheckIn,
          checkOut: target.requestedCheckOut,
          workMode: 'Office',
          source: 'PROXY',
          remarks: `Regularized: ${target.reason}`,
          shift: staff ? staff.shift : 'Morning Shift • 09:00 – 18:00',
          markedBy: this.currentUserName(),
          markedByRole: this.currentUserRole(),
          updatedAt: nowIso,
          totalMinutes,
        };
        this.upsertRecord(approvedRecord);
      }
    };

    if (this.useMockFallback()) {
      applyUpdate();
      return of(updatedReq);
    }

    return this.http
      .patch<RegularizationRequest>(`${API_BASE}/regularizations/${requestId}`, {
        decision,
        comment,
      })
      .pipe(
        tap(() => applyUpdate()),
        catchError(() => {
          applyUpdate();
          return of(updatedReq);
        }),
      );
  }

  getMonthlyKpis(userId: string, year: number, monthIndex: number): MonthlyKpiSummary {
    const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const userMonthRecords = this.records().filter(
      (r) => r.userId === userId && r.date.startsWith(prefix),
    );

    let presentDays = 0;
    let absentDays = 0;
    let lateOrHalfDays = 0;
    let leaveOrWfhDays = 0;
    let totalMinutes = 0;

    for (const rec of userMonthRecords) {
      totalMinutes += rec.totalMinutes;
      if (rec.status === 'Present') {
        presentDays += 1;
      } else if (rec.status === 'Absent') {
        absentDays += 1;
      } else if (rec.status === 'Late' || rec.status === 'Half Day') {
        lateOrHalfDays += 1;
      } else if (rec.status === 'Leave' || rec.status === 'WFH') {
        leaveOrWfhDays += 1;
      }
    }

    const workingDaysCount = presentDays + absentDays + lateOrHalfDays + leaveOrWfhDays;
    let attendanceRatePercent = 100;
    if (workingDaysCount > 0) {
      const attended = presentDays + lateOrHalfDays + leaveOrWfhDays;
      attendanceRatePercent = Math.round((attended / workingDaysCount) * 100);
    }

    return {
      presentDays,
      absentDays,
      lateOrHalfDays,
      leaveOrWfhDays,
      totalMinutes,
      totalHoursFormatted: formatDurationMinutes(totalMinutes),
      attendanceRatePercent,
    };
  }

  getCalendarGrid(userId: string, year: number, monthIndex: number): CalendarDayCell[] {
    const firstDay = new Date(year, monthIndex, 1);
    const startDayOfWeek = firstDay.getDay(); // 0 = Sun
    const gridStart = new Date(year, monthIndex, 1 - startDayOfWeek);
    const todayStr = this.todayDateStr();

    const userRecordsMap = new Map<string, AttendanceRecord>();
    for (const rec of this.records()) {
      if (rec.userId === userId) {
        userRecordsMap.set(rec.date, rec);
      }
    }

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < 42; i += 1) {
      const cellDate = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + i,
      );
      const dateStr = formatDateYmd(cellDate);
      const isCurrentMonth = cellDate.getMonth() === monthIndex;
      const dayOfWeek = cellDate.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const record = userRecordsMap.get(dateStr) ?? null;

      cells.push({
        dateStr,
        dayNumber: cellDate.getDate(),
        isCurrentMonth,
        isToday: dateStr === todayStr,
        isWeekend,
        record,
        dotColor: this.resolveDotColor(record, isWeekend, isCurrentMonth),
      });
    }

    return cells;
  }

  getRecordForStaffOnDate(userId: string, date: string): AttendanceRecord | null {
    const found = this.records().find((r) => r.userId === userId && r.date === date);
    if (found) {
      return found;
    }
    return null;
  }

  filterReportRecords(filter: AttendanceReportFilter): AttendanceRecord[] {
    const query = filter.searchQuery.trim().toLowerCase();

    return this.records()
      .filter((rec) => {
        if (filter.fromDate && rec.date < filter.fromDate) {
          return false;
        }
        if (filter.toDate && rec.date > filter.toDate) {
          return false;
        }
        if (filter.department && filter.department !== 'ALL' && rec.department !== filter.department) {
          return false;
        }
        if (filter.status && filter.status !== 'ALL' && rec.status !== filter.status) {
          return false;
        }
        if (query.length > 0) {
          const matchesName = rec.userName.toLowerCase().includes(query);
          const matchesId = rec.userId.toLowerCase().includes(query);
          const matchesCentre = rec.centre.toLowerCase().includes(query);
          if (!matchesName && !matchesId && !matchesCentre) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) {
          return b.date.localeCompare(a.date);
        }
        return a.userName.localeCompare(b.userName);
      });
  }

  exportToCsv(records: AttendanceRecord[], filenamePrefix = 'suvidha-attendance-report'): void {
    const headers = [
      'Employee ID',
      'Employee Name',
      'Department',
      'Role',
      'Centre',
      'Date',
      'Status',
      'Check In',
      'Check Out',
      'Total Hours',
      'Work Mode',
      'Source',
      'Marked By',
      'Remarks',
    ];

    const lines: string[] = [headers.map(escapeCsvCell).join(',')];

    for (const rec of records) {
      const row = [
        rec.userId,
        rec.userName,
        rec.department,
        rec.role,
        rec.centre,
        rec.date,
        rec.status,
        rec.checkIn ?? '-',
        rec.checkOut ?? '-',
        rec.totalMinutes > 0 ? formatDurationMinutes(rec.totalMinutes) : '-',
        rec.workMode,
        rec.source,
        rec.markedBy ?? '-',
        rec.remarks || '-',
      ];
      lines.push(row.map((cell) => escapeCsvCell(String(cell))).join(','));
    }

    const csvContent = `\uFEFF${lines.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenamePrefix}-${formatDateYmd(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  formatDuration(minutes: number): string {
    if (minutes <= 0) {
      return '0h 00m';
    }
    return formatDurationMinutes(minutes);
  }

  resetDemoData(): void {
    try {
      localStorage.removeItem(STORAGE_RECORDS_KEY);
      localStorage.removeItem(STORAGE_REG_KEY);
    } catch {
      // ignore storage errors
    }
    this.records.set(this.seedDemoRecords());
    this.regularizations.set(this.seedDemoRegularizations());
  }

  private resolveDotColor(
    record: AttendanceRecord | null,
    isWeekend: boolean,
    isCurrentMonth: boolean,
  ): CalendarDotColor {
    if (!isCurrentMonth) {
      return 'none';
    }
    if (!record) {
      if (isWeekend) {
        return 'grey';
      }
      return 'none';
    }
    if (record.status === 'Present') {
      return 'green';
    }
    if (record.status === 'Absent') {
      return 'red';
    }
    if (record.status === 'Late' || record.status === 'Half Day') {
      return 'amber';
    }
    if (record.status === 'Leave' || record.status === 'WFH') {
      return 'blue';
    }
    if (record.status === 'Holiday' || record.status === 'Week Off') {
      return 'grey';
    }
    return 'none';
  }

  private buildProxyRecord(
    staff: StaffMember,
    date: string,
    status: AttendanceStatus,
    auditReason: string,
  ): AttendanceRecord {
    let checkIn: string | null = '09:00';
    let checkOut: string | null = '18:00';
    let workMode: WorkMode = 'Office';
    let totalMinutes = 540;

    if (status === 'Absent' || status === 'Leave') {
      checkIn = null;
      checkOut = null;
      totalMinutes = 0;
    } else if (status === 'Half Day') {
      checkIn = '09:15';
      checkOut = '13:30';
      totalMinutes = 255;
    } else if (status === 'WFH') {
      workMode = 'WFH';
      checkIn = '09:05';
      checkOut = '18:10';
      totalMinutes = 545;
    } else if (status === 'Late') {
      checkIn = '10:15';
      checkOut = '18:30';
      totalMinutes = 495;
    }

    return {
      id: `ATT-${staff.id}-${date}`,
      userId: staff.id,
      userName: staff.name,
      userInitials: staff.initials,
      department: staff.department,
      role: staff.role,
      centre: staff.centre,
      date,
      status,
      checkIn,
      checkOut,
      workMode,
      source: 'PROXY',
      remarks: auditReason.trim(),
      shift: staff.shift,
      markedBy: this.currentUserName(),
      markedByRole: this.currentUserRole(),
      updatedAt: new Date().toISOString(),
      totalMinutes,
    };
  }

  private upsertRecord(record: AttendanceRecord): void {
    this.records.update((list) => {
      const idx = list.findIndex((r) => r.userId === record.userId && r.date === record.date);
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = record;
        return copy;
      }
      return [record, ...list];
    });
    this.persistRecords();
  }

  private upsertManyRecords(incoming: AttendanceRecord[]): void {
    this.records.update((list) => {
      const copy = [...list];
      for (const rec of incoming) {
        const idx = copy.findIndex((r) => r.userId === rec.userId && r.date === rec.date);
        if (idx >= 0) {
          copy[idx] = rec;
        } else {
          copy.unshift(rec);
        }
      }
      return copy;
    });
    this.persistRecords();
  }

  private persistRecords(): void {
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(this.records()));
    } catch {
      // ignore storage quota errors
    }
  }

  private persistRegularizations(): void {
    try {
      localStorage.setItem(STORAGE_REG_KEY, JSON.stringify(this.regularizations()));
    } catch {
      // ignore storage quota errors
    }
  }

  private loadInitialRecords(): AttendanceRecord[] {
    try {
      const raw = localStorage.getItem(STORAGE_RECORDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AttendanceRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fall back to seeded records
    }
    return this.seedDemoRecords();
  }

  private loadInitialRegularizations(): RegularizationRequest[] {
    try {
      const raw = localStorage.getItem(STORAGE_REG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RegularizationRequest[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fall back to seeded requests
    }
    return this.seedDemoRegularizations();
  }

  private seedDemoRecords(): AttendanceRecord[] {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const currentDay = today.getDate();
    const seeded: AttendanceRecord[] = [];

    // Seed current month up to yesterday for all staff
    for (let day = 1; day < currentDay; day += 1) {
      const d = new Date(year, month, day);
      const dateStr = formatDateYmd(d);
      const dow = d.getDay();

      for (let sIdx = 0; sIdx < DEMO_STAFF.length; sIdx += 1) {
        const staff = DEMO_STAFF[sIdx];

        if (dow === 0 || dow === 6) {
          seeded.push({
            id: `ATT-${staff.id}-${dateStr}`,
            userId: staff.id,
            userName: staff.name,
            userInitials: staff.initials,
            department: staff.department,
            role: staff.role,
            centre: staff.centre,
            date: dateStr,
            status: 'Week Off',
            checkIn: null,
            checkOut: null,
            workMode: 'Office',
            source: 'SELF',
            remarks: 'Scheduled weekend off',
            shift: staff.shift,
            updatedAt: d.toISOString(),
            totalMinutes: 0,
          });
          continue;
        }

        // Deterministic variety per day & staff
        const pattern = (day + sIdx * 3) % 13;
        let status: AttendanceStatus = 'Present';
        let checkIn: string | null = '09:02';
        let checkOut: string | null = '18:08';
        let workMode: WorkMode = 'Office';
        let source: 'SELF' | 'PROXY' = 'SELF';
        let markedBy: string | undefined;
        let remarks = 'Regular shift completed';

        if (pattern === 4) {
          status = 'Late';
          checkIn = '09:52';
          checkOut = '18:25';
          remarks = 'Traffic delay on Western Express Highway';
        } else if (pattern === 7) {
          status = 'WFH';
          checkIn = '09:00';
          checkOut = '18:05';
          workMode = 'WFH';
          remarks = 'Remote reporting & audit review';
        } else if (pattern === 9) {
          status = 'Half Day';
          checkIn = '09:10';
          checkOut = '13:45';
          remarks = 'Approved half-day personal leave';
        } else if (pattern === 11) {
          status = 'Absent';
          checkIn = null;
          checkOut = null;
          remarks = 'Missed punch / unscheduled absence';
        } else if (pattern === 12) {
          status = 'Leave';
          checkIn = null;
          checkOut = null;
          remarks = 'Planned casual leave';
        } else if (pattern === 5) {
          status = 'Present';
          source = 'PROXY';
          markedBy = 'Ananya Sharma';
          workMode = 'On-Duty';
          checkIn = '08:55';
          checkOut = '17:50';
          remarks = 'Field visit — biometric device offline';
        }

        seeded.push({
          id: `ATT-${staff.id}-${dateStr}`,
          userId: staff.id,
          userName: staff.name,
          userInitials: staff.initials,
          department: staff.department,
          role: staff.role,
          centre: staff.centre,
          date: dateStr,
          status,
          checkIn,
          checkOut,
          workMode,
          source,
          remarks,
          shift: staff.shift,
          markedBy,
          markedByRole: markedBy ? 'Super Admin' : undefined,
          updatedAt: d.toISOString(),
          totalMinutes: computeMinutesBetween(checkIn, checkOut),
        });
      }
    }

    // Also seed a few team members for today (excluding primary self user USR-1042 so user can test Clock In!)
    const todayStr = formatDateYmd(today);
    for (let sIdx = 1; sIdx < 6; sIdx += 1) {
      const staff = DEMO_STAFF[sIdx];
      const isProxy = sIdx === 3;
      seeded.push({
        id: `ATT-${staff.id}-${todayStr}`,
        userId: staff.id,
        userName: staff.name,
        userInitials: staff.initials,
        department: staff.department,
        role: staff.role,
        centre: staff.centre,
        date: todayStr,
        status: sIdx === 2 ? 'WFH' : 'Present',
        checkIn: sIdx === 4 ? '09:42' : '09:04',
        checkOut: null,
        workMode: sIdx === 2 ? 'WFH' : 'Office',
        source: isProxy ? 'PROXY' : 'SELF',
        remarks: isProxy ? 'Biometric issue at Dadar East Hub' : 'On shift',
        shift: staff.shift,
        markedBy: isProxy ? 'Ananya Sharma' : undefined,
        markedByRole: isProxy ? 'Super Admin' : undefined,
        updatedAt: today.toISOString(),
        totalMinutes: 0,
      });
    }

    return seeded;
  }

  private seedDemoRegularizations(): RegularizationRequest[] {
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - 1));
    const twoDaysAgo = new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - 2));
    const fourDaysAgo = new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - 4));

    return [
      {
        id: 'REG-2001',
        userId: 'USR-1044',
        userName: 'Priya Nair',
        userInitials: 'PN',
        department: 'Water & Energy',
        date: formatDateYmd(yesterday),
        currentStatus: 'Absent',
        requestedCheckIn: '09:10',
        requestedCheckOut: '18:15',
        reason: 'Visited Andheri pumping station directly in the morning; missed hub biometric punch.',
        status: 'Pending',
        submittedAt: yesterday.toISOString(),
      },
      {
        id: 'REG-2002',
        userId: 'USR-1045',
        userName: 'Vikram Kulkarni',
        userInitials: 'VK',
        department: 'Sanitation',
        date: formatDateYmd(twoDaysAgo),
        currentStatus: 'Half Day',
        requestedCheckIn: '09:00',
        requestedCheckOut: '18:00',
        reason: 'Power outage at Dadar East Hub prevented evening biometric check-out.',
        status: 'Pending',
        submittedAt: twoDaysAgo.toISOString(),
      },
      {
        id: 'REG-2003',
        userId: 'USR-1042',
        userName: 'Ananya Sharma',
        userInitials: 'AS',
        department: 'Administration',
        date: formatDateYmd(fourDaysAgo),
        currentStatus: 'Late',
        requestedCheckIn: '09:00',
        requestedCheckOut: '18:30',
        reason: 'Early morning municipal coordination meeting at BMC HQ before reaching office.',
        status: 'Approved',
        submittedAt: fourDaysAgo.toISOString(),
        reviewedBy: 'System Admin',
        reviewComment: 'Verified with BMC meeting invite.',
        reviewedAt: twoDaysAgo.toISOString(),
      },
    ];
  }
}
