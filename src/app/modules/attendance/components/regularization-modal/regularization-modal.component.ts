import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AttendanceI18nService, AttendanceTranslatePipe } from '../../i18n/attendance-i18n';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-regularization-modal',
  standalone: true,
  imports: [FormsModule, MatIconModule, AttendanceTranslatePipe],
  templateUrl: './regularization-modal.component.html',
  styleUrl: './regularization-modal.component.scss',
})
export class RegularizationModalComponent {
  private readonly attendanceService = inject(AttendanceService);
  private readonly i18n = inject(AttendanceI18nService);

  readonly isOpen = input<boolean>(false);
  readonly prefilledDate = input<string>('');
  readonly closed = output<void>();
  readonly submitted = output<void>();

  readonly date = signal<string>('');
  readonly requestedCheckIn = signal<string>('09:00');
  readonly requestedCheckOut = signal<string>('18:00');
  readonly reason = signal<string>('');
  readonly errorMsg = signal<string>('');
  readonly isSubmitting = signal<boolean>(false);

  constructor() {
    effect(() => {
      if (this.isOpen()) {
        const pre = this.prefilledDate();
        this.date.set(pre || this.attendanceService.todayDateStr());
        this.requestedCheckIn.set('09:00');
        this.requestedCheckOut.set('18:00');
        this.reason.set('');
        this.errorMsg.set('');
      }
    });
  }

  onSubmit(): void {
    const cleanReason = this.reason().trim();
    if (!this.date() || !this.requestedCheckIn() || !this.requestedCheckOut()) {
      this.errorMsg.set('Please fill all required fields.');
      return;
    }
    if (cleanReason.length < 5) {
      this.errorMsg.set('Please provide a clear reason (at least 5 characters).');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMsg.set('');

    this.attendanceService
      .submitRegularization({
        date: this.date(),
        requestedCheckIn: this.requestedCheckIn(),
        requestedCheckOut: this.requestedCheckOut(),
        reason: cleanReason,
      })
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.attendanceService.showToast(
            'success',
            this.i18n.translate('Regularization request submitted!'),
          );
          this.submitted.emit();
          this.closed.emit();
        },
        error: () => {
          this.isSubmitting.set(false);
        },
      });
  }

  close(): void {
    this.closed.emit();
  }
}
