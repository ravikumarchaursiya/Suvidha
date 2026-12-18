import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { AttendanceI18nService, AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { AttendanceRecord, AttendanceStatus } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-attendance-reports',
  standalone: true,
  imports: [FormsModule, MatIconModule, MatPaginatorModule, AttendanceTranslatePipe],
  templateUrl: './attendance-reports.component.html',
  styleUrl: './attendance-reports.component.scss',
})
export class AttendanceReportsComponent {
  readonly attendanceService = inject(AttendanceService);
  private readonly i18n = inject(AttendanceI18nService);

  private readonly now = new Date();
  private readonly monthStartStr = `${this.now.getFullYear()}-${String(this.now.getMonth() + 1).padStart(2, '0')}-01`;

  readonly fromDate = signal<string>(this.monthStartStr);
  readonly toDate = signal<string>(this.attendanceService.todayDateStr());
  readonly department = signal<string>('ALL');
  readonly status = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(10);

  readonly statusOptions: AttendanceStatus[] = [
    'Present',
    'Absent',
    'Late',
    'Half Day',
    'Leave',
    'WFH',
    'Week Off',
  ];

  readonly filteredRecords = computed<AttendanceRecord[]>(() => {
    return this.attendanceService.filterReportRecords({
      fromDate: this.fromDate(),
      toDate: this.toDate(),
      department: this.department(),
      status: this.status(),
      searchQuery: this.searchQuery(),
    });
  });

  readonly totalFilteredHours = computed<string>(() => {
    let mins = 0;
    for (const rec of this.filteredRecords()) {
      mins += rec.totalMinutes;
    }
    return this.attendanceService.formatDuration(mins);
  });

  readonly avgDailyHours = computed<string>(() => {
    const withHours = this.filteredRecords().filter((r) => r.totalMinutes > 0);
    if (withHours.length === 0) {
      return '0h 00m';
    }
    let total = 0;
    for (const rec of withHours) {
      total += rec.totalMinutes;
    }
    return this.attendanceService.formatDuration(Math.round(total / withHours.length));
  });

  readonly paginatedRecords = computed<AttendanceRecord[]>(() => {
    const all = this.filteredRecords();
    const start = this.pageIndex() * this.pageSize();
    return all.slice(start, start + this.pageSize());
  });

  onFilterChange(): void {
    this.pageIndex.set(0);
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  resetFilters(): void {
    this.fromDate.set(this.monthStartStr);
    this.toDate.set(this.attendanceService.todayDateStr());
    this.department.set('ALL');
    this.status.set('ALL');
    this.searchQuery.set('');
    this.pageIndex.set(0);
  }

  exportCsv(): void {
    const list = this.filteredRecords();
    if (list.length === 0) {
      return;
    }
    this.attendanceService.exportToCsv(list);
    this.attendanceService.showToast('success', this.i18n.translate('CSV exported successfully!'));
  }

  getStatusPillClass(status: string): string {
    if (status === 'Present') {
      return 'pill-green';
    }
    if (status === 'Absent') {
      return 'pill-red';
    }
    if (status === 'Late' || status === 'Half Day') {
      return 'pill-amber';
    }
    if (status === 'WFH' || status === 'Leave') {
      return 'pill-blue';
    }
    return 'pill-grey';
  }
}
