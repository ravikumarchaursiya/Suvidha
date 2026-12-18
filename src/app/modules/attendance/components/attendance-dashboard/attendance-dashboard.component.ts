import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { LanguageSwitcherComponent } from '../../../../shared/components/language-switcher';
import { AttendanceI18nService, AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { AttendanceTab, MonthlyKpiSummary } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';
import { AttendanceCalendarComponent } from '../attendance-calendar/attendance-calendar.component';
import { AttendanceReportsComponent } from '../attendance-reports/attendance-reports.component';
import { ProxyAttendanceComponent } from '../proxy-attendance/proxy-attendance.component';
import { RegularizationApprovalsComponent } from '../regularization-approvals/regularization-approvals.component';
import { RegularizationModalComponent } from '../regularization-modal/regularization-modal.component';
import { SelfPunchCardComponent } from '../self-punch-card/self-punch-card.component';

@Component({
  selector: 'app-attendance-dashboard',
  standalone: true,
  imports: [
    MatIconModule,
    LanguageSwitcherComponent,
    AttendanceTranslatePipe,
    SelfPunchCardComponent,
    AttendanceCalendarComponent,
    ProxyAttendanceComponent,
    RegularizationApprovalsComponent,
    RegularizationModalComponent,
    AttendanceReportsComponent,
  ],
  templateUrl: './attendance-dashboard.component.html',
  styleUrl: './attendance-dashboard.component.scss',
})
export class AttendanceDashboardComponent {
  readonly attendanceService = inject(AttendanceService);
  private readonly i18n = inject(AttendanceI18nService);

  readonly activeTab = signal<AttendanceTab>('my-attendance');
  readonly isLoading = signal<boolean>(true);
  readonly modalOpen = signal<boolean>(false);
  readonly modalPrefilledDate = signal<string>('');

  readonly isProxyAuthorized = this.attendanceService.isProxyAuthorized;
  readonly pendingCount = this.attendanceService.pendingRegularizationCount;
  readonly teamPulse = this.attendanceService.todayTeamPulse;

  readonly kpis = computed<MonthlyKpiSummary>(() => {
    // Subscribe to records changes
    this.attendanceService.records();
    const now = new Date();
    return this.attendanceService.getMonthlyKpis(
      this.attendanceService.currentUserId(),
      now.getFullYear(),
      now.getMonth(),
    );
  });

  constructor() {
    setTimeout(() => {
      this.isLoading.set(false);
    }, 260);
  }

  selectTab(tab: AttendanceTab): void {
    if (tab === 'proxy' && !this.isProxyAuthorized()) {
      return;
    }
    this.activeTab.set(tab);
  }

  openRegularizationModal(prefilledDate = ''): void {
    this.modalPrefilledDate.set(prefilledDate);
    this.modalOpen.set(true);
  }

  closeRegularizationModal(): void {
    this.modalOpen.set(false);
  }

  onResetDemo(): void {
    this.attendanceService.resetDemoData();
    this.attendanceService.showToast('info', this.i18n.translate('Demo data restored!'));
  }
}
