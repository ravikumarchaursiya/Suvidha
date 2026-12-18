import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AttendanceI18nService, AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { AttendanceRecord, WorkMode } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-self-punch-card',
  standalone: true,
  imports: [FormsModule, MatIconModule, AttendanceTranslatePipe],
  templateUrl: './self-punch-card.component.html',
  styleUrl: './self-punch-card.component.scss',
})
export class SelfPunchCardComponent {
  readonly attendanceService = inject(AttendanceService);
  private readonly i18n = inject(AttendanceI18nService);
  private readonly destroyRef = inject(DestroyRef);

  readonly workModes: WorkMode[] = ['Office', 'WFH', 'On-Duty'];
  readonly selectedMode = signal<WorkMode>('Office');
  readonly remarksInput = signal<string>('');
  readonly nowTick = signal<Date>(new Date());
  readonly isPunching = signal<boolean>(false);

  readonly todayRecord = this.attendanceService.todaySelfRecord;

  readonly punchState = computed<'NOT_STARTED' | 'CLOCKED_IN' | 'CLOCKED_OUT'>(() => {
    const rec = this.todayRecord();
    if (!rec || !rec.checkIn) {
      return 'NOT_STARTED';
    }
    if (!rec.checkOut) {
      return 'CLOCKED_IN';
    }
    return 'CLOCKED_OUT';
  });

  readonly liveTimerDisplay = computed<string>(() => {
    const rec = this.todayRecord();
    const now = this.nowTick();

    if (!rec || !rec.checkIn) {
      return '00:00:00';
    }

    const [inH, inM] = rec.checkIn.split(':').map(Number);
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), inH, inM, 0);

    let end = now;
    if (rec.checkOut) {
      const [outH, outM] = rec.checkOut.split(':').map(Number);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), outH, outM, 0);
    }

    const diffSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
    const hrs = Math.floor(diffSeconds / 3600);
    const mins = Math.floor((diffSeconds % 3600) / 60);
    const secs = diffSeconds % 60;

    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  });

  readonly shiftProgressPercent = computed<number>(() => {
    const rec = this.todayRecord();
    const now = this.nowTick();
    if (!rec || !rec.checkIn) {
      return 0;
    }
    const [inH, inM] = rec.checkIn.split(':').map(Number);
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), inH, inM, 0);
    let end = now;
    if (rec.checkOut) {
      const [outH, outM] = rec.checkOut.split(':').map(Number);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), outH, outM, 0);
    }
    const elapsedMins = Math.max(0, (end.getTime() - start.getTime()) / 60000);
    const pct = Math.round((elapsedMins / 540) * 100);
    if (pct > 100) {
      return 100;
    }
    return pct;
  });

  readonly recentSelfRecords = computed<AttendanceRecord[]>(() => {
    const uid = this.attendanceService.currentUserId();
    return this.attendanceService
      .records()
      .filter((r) => r.userId === uid)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  });

  constructor() {
    const timer = setInterval(() => {
      this.nowTick.set(new Date());
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  selectMode(mode: WorkMode): void {
    if (this.punchState() !== 'NOT_STARTED') {
      return;
    }
    this.selectedMode.set(mode);
  }

  handlePunchAction(): void {
    const state = this.punchState();
    if (state === 'CLOCKED_OUT' || this.isPunching()) {
      return;
    }

    this.isPunching.set(true);

    if (state === 'NOT_STARTED') {
      this.attendanceService.clockIn(this.selectedMode(), this.remarksInput()).subscribe({
        next: () => {
          this.isPunching.set(false);
          this.remarksInput.set('');
          this.attendanceService.showToast(
            'success',
            this.i18n.translate('Clocked in successfully!'),
          );
        },
        error: () => {
          this.isPunching.set(false);
        },
      });
    } else {
      this.attendanceService.clockOut(this.remarksInput()).subscribe({
        next: () => {
          this.isPunching.set(false);
          this.remarksInput.set('');
          this.attendanceService.showToast(
            'info',
            this.i18n.translate('Clocked out successfully!'),
          );
        },
        error: () => {
          this.isPunching.set(false);
        },
      });
    }
  }

  getStatusClass(status: string): string {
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
