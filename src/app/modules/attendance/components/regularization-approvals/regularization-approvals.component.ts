import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { AttendanceI18nService, AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { RegularizationRequest, RegularizationStatus } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-regularization-approvals',
  standalone: true,
  imports: [FormsModule, MatIconModule, MatPaginatorModule, AttendanceTranslatePipe],
  templateUrl: './regularization-approvals.component.html',
  styleUrl: './regularization-approvals.component.scss',
})
export class RegularizationApprovalsComponent {
  readonly attendanceService = inject(AttendanceService);
  private readonly i18n = inject(AttendanceI18nService);

  readonly openModal = output<void>();

  readonly statusFilter = signal<'ALL' | RegularizationStatus>('ALL');
  readonly reviewComments = signal<Record<string, string>>({});
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(6);

  readonly isAdmin = this.attendanceService.isProxyAuthorized;

  readonly filteredRequests = computed<RegularizationRequest[]>(() => {
    const all = this.attendanceService.regularizations();
    const uid = this.attendanceService.currentUserId();
    const filter = this.statusFilter();

    const scoped = this.isAdmin() ? all : all.filter((r) => r.userId === uid);
    if (filter === 'ALL') {
      return scoped;
    }
    return scoped.filter((r) => r.status === filter);
  });

  readonly paginatedRequests = computed<RegularizationRequest[]>(() => {
    const all = this.filteredRequests();
    const start = this.pageIndex() * this.pageSize();
    return all.slice(start, start + this.pageSize());
  });

  setFilter(status: 'ALL' | RegularizationStatus): void {
    this.statusFilter.set(status);
    this.pageIndex.set(0);
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  getComment(id: string): string {
    return this.reviewComments()[id] ?? '';
  }

  setComment(id: string, value: string): void {
    this.reviewComments.update((map) => ({ ...map, [id]: value }));
  }

  review(req: RegularizationRequest, decision: 'Approved' | 'Rejected'): void {
    const comment = this.getComment(req.id);
    this.attendanceService.reviewRegularization(req.id, decision, comment).subscribe({
      next: () => {
        if (decision === 'Approved') {
          this.attendanceService.showToast('success', this.i18n.translate('Request approved!'));
        } else {
          this.attendanceService.showToast('warning', this.i18n.translate('Request rejected.'));
        }
      },
    });
  }

  getStatusPillClass(status: RegularizationStatus): string {
    if (status === 'Approved') {
      return 'pill-green';
    }
    if (status === 'Rejected') {
      return 'pill-red';
    }
    return 'pill-amber';
  }
}
