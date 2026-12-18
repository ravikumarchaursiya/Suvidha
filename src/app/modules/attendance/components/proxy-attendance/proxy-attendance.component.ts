import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { AttendanceI18nService, AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { AttendanceRecord, AttendanceStatus, StaffMember } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-proxy-attendance',
  standalone: true,
  imports: [FormsModule, MatIconModule, MatPaginatorModule, AttendanceTranslatePipe],
  templateUrl: './proxy-attendance.component.html',
  styleUrl: './proxy-attendance.component.scss',
})
export class ProxyAttendanceComponent {
  readonly attendanceService = inject(AttendanceService);
  private readonly i18n = inject(AttendanceI18nService);

  readonly isAuthorized = this.attendanceService.isProxyAuthorized;
  readonly selectedDate = signal<string>(this.attendanceService.todayDateStr());
  readonly selectedDepartment = signal<string>('ALL');
  readonly searchQuery = signal<string>('');
  readonly auditReason = signal<string>('');
  readonly reasonError = signal<boolean>(false);
  readonly selectedIds = signal<Set<string>>(new Set());
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(5);

  readonly quickStatuses: AttendanceStatus[] = ['Present', 'Absent', 'Half Day', 'Leave', 'WFH'];
  readonly auditPresets = ['Biometric issue', 'Field visit', 'Network outage', 'Training session'];

  readonly filteredStaff = computed<StaffMember[]>(() => {
    const dept = this.selectedDepartment();
    const query = this.searchQuery().trim().toLowerCase();

    return this.attendanceService.staffDirectory().filter((staff) => {
      if (dept !== 'ALL' && staff.department !== dept) {
        return false;
      }
      if (query.length > 0) {
        const matchName = staff.name.toLowerCase().includes(query);
        const matchId = staff.id.toLowerCase().includes(query);
        const matchRole = staff.role.toLowerCase().includes(query);
        if (!matchName && !matchId && !matchRole) {
          return false;
        }
      }
      return true;
    });
  });

  readonly allVisibleSelected = computed<boolean>(() => {
    const visible = this.paginatedStaff();
    if (visible.length === 0) {
      return false;
    }
    const selected = this.selectedIds();
    return visible.every((s) => selected.has(s.id));
  });

  readonly paginatedStaff = computed<StaffMember[]>(() => {
    const all = this.filteredStaff();
    const start = this.pageIndex() * this.pageSize();
    return all.slice(start, start + this.pageSize());
  });

  readonly selectedCount = computed<number>(() => this.selectedIds().size);

  onFilterChange(): void {
    this.pageIndex.set(0);
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  getRecord(userId: string): AttendanceRecord | null {
    // Subscribe to records signal
    this.attendanceService.records();
    return this.attendanceService.getRecordForStaffOnDate(userId, this.selectedDate());
  }

  isSelected(userId: string): boolean {
    return this.selectedIds().has(userId);
  }

  toggleSelect(userId: string): void {
    this.selectedIds.update((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }

  toggleSelectAll(): void {
    const visible = this.paginatedStaff();
    if (this.allVisibleSelected()) {
      this.selectedIds.set(new Set());
      return;
    }
    const next = new Set(this.selectedIds());
    for (const staff of visible) {
      next.add(staff.id);
    }
    this.selectedIds.set(next);
  }

  applyPresetReason(preset: string): void {
    this.auditReason.set(this.i18n.translate(preset));
    this.reasonError.set(false);
  }

  markSingle(staff: StaffMember, status: AttendanceStatus): void {
    const reason = this.auditReason().trim();
    if (reason.length < 3) {
      this.reasonError.set(true);
      this.attendanceService.showToast(
        'warning',
        this.i18n.translate('Please enter an audit reason before marking proxy attendance.'),
      );
      return;
    }
    this.reasonError.set(false);

    this.attendanceService
      .markProxySingle(staff, this.selectedDate(), status, reason)
      .subscribe({
        next: () => {
          this.attendanceService.showToast(
            'success',
            this.i18n.translate('Proxy attendance updated!'),
          );
        },
      });
  }

  markSelectedPresent(): void {
    const reason = this.auditReason().trim();
    if (reason.length < 3) {
      this.reasonError.set(true);
      this.attendanceService.showToast(
        'warning',
        this.i18n.translate('Please enter an audit reason before marking proxy attendance.'),
      );
      return;
    }
    this.reasonError.set(false);

    const ids = this.selectedIds();
    const targets = this.attendanceService.staffDirectory().filter((s) => ids.has(s.id));
    if (targets.length === 0) {
      return;
    }

    this.attendanceService
      .markProxyBulk(targets, this.selectedDate(), 'Present', reason)
      .subscribe({
        next: () => {
          this.selectedIds.set(new Set());
          this.attendanceService.showToast(
            'success',
            this.i18n.translate('Bulk proxy attendance updated!'),
          );
        },
      });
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
