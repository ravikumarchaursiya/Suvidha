import { Component, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { CalendarDayCell } from '../../models/attendance.model';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-attendance-calendar',
  standalone: true,
  imports: [MatIconModule, AttendanceTranslatePipe],
  templateUrl: './attendance-calendar.component.html',
  styleUrl: './attendance-calendar.component.scss',
})
export class AttendanceCalendarComponent {
  readonly attendanceService = inject(AttendanceService);
  readonly requestRegularization = output<string>();

  private readonly now = new Date();
  readonly currentYear = signal<number>(this.now.getFullYear());
  readonly currentMonthIndex = signal<number>(this.now.getMonth());
  readonly selectedCell = signal<CalendarDayCell | null>(null);

  readonly weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  readonly monthLabel = computed(() => {
    const d = new Date(this.currentYear(), this.currentMonthIndex(), 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  });

  readonly calendarCells = computed<CalendarDayCell[]>(() => {
    // Subscribe to records signal via getCalendarGrid
    this.attendanceService.records();
    return this.attendanceService.getCalendarGrid(
      this.attendanceService.currentUserId(),
      this.currentYear(),
      this.currentMonthIndex(),
    );
  });

  prevMonth(): void {
    const m = this.currentMonthIndex();
    if (m === 0) {
      this.currentMonthIndex.set(11);
      this.currentYear.update((y) => y - 1);
    } else {
      this.currentMonthIndex.set(m - 1);
    }
    this.selectedCell.set(null);
  }

  nextMonth(): void {
    const m = this.currentMonthIndex();
    if (m === 11) {
      this.currentMonthIndex.set(0);
      this.currentYear.update((y) => y + 1);
    } else {
      this.currentMonthIndex.set(m + 1);
    }
    this.selectedCell.set(null);
  }

  goToday(): void {
    const today = new Date();
    this.currentYear.set(today.getFullYear());
    this.currentMonthIndex.set(today.getMonth());
    const todayCell = this.calendarCells().find((c) => c.isToday) ?? null;
    this.selectedCell.set(todayCell);
  }

  selectDay(cell: CalendarDayCell): void {
    if (!cell.isCurrentMonth) {
      return;
    }
    this.selectedCell.set(cell);
  }

  closeDrawer(): void {
    this.selectedCell.set(null);
  }

  canRegularize(cell: CalendarDayCell): boolean {
    if (!cell.isCurrentMonth) {
      return false;
    }
    if (!cell.record) {
      return !cell.isWeekend && cell.dateStr <= this.attendanceService.todayDateStr();
    }
    const status = cell.record.status;
    return status === 'Absent' || status === 'Late' || status === 'Half Day' || status === 'Unmarked';
  }

  onRequestRegularization(dateStr: string): void {
    this.requestRegularization.emit(dateStr);
  }

  getStatusBadgeClass(dotColor: string): string {
    if (dotColor === 'green') {
      return 'pill-green';
    }
    if (dotColor === 'red') {
      return 'pill-red';
    }
    if (dotColor === 'amber') {
      return 'pill-amber';
    }
    if (dotColor === 'blue') {
      return 'pill-blue';
    }
    return 'pill-grey';
  }
}
