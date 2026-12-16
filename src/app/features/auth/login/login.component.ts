import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_CONFIG } from '../../../core/config/app-version';
import { UserRole } from '../../../core/config/navigation.config';

type LoginStep = 'credentials' | 'otp' | 'forgot';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly config = APP_CONFIG;

  readonly logoUrl = 'assets/images/logo.jpeg';
  readonly heroImageUrl = 'assets/images/suvidha-centre.png';
  readonly secondaryImageUrl = 'assets/images/suvidha.jpeg';

  readonly step = signal<LoginStep>('credentials');
  readonly forgotOtpSent = signal(false);

  mobileNumber = '9876543210';
  password = 'password123';
  otp = '';
  selectedRole: UserRole = 'Super Admin';

  forgotMobile = '';
  forgotOtp = '';
  newPassword = '';
  confirmPassword = '';

  readonly errorMsg = signal('');
  readonly infoMsg = signal('');
  readonly successMsg = signal('');
  readonly resendSeconds = signal(0);

  private timerId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.clearTimer());
  }

  onSubmitCredentials(): void {
    const cleanMobile = this.normalizeMobile(this.mobileNumber);
    if (cleanMobile.length !== 10) {
      this.errorMsg.set('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!this.password.trim()) {
      this.errorMsg.set('Please enter your password.');
      return;
    }
    if (!this.authService.validateCredentials(cleanMobile, this.password)) {
      this.errorMsg.set('Invalid mobile number or password.');
      return;
    }

    this.mobileNumber = cleanMobile;
    this.otp = '';
    this.clearMessages();
    const generatedOtp = this.authService.sendOtp(cleanMobile);
    this.step.set('otp');
    this.startResendCooldown();
    this.infoMsg.set(
      `OTP sent to +91 ${this.maskMobile(cleanMobile)} (Demo OTP: ${generatedOtp})`,
    );
  }

  onVerifyOtp(): void {
    const cleanOtp = this.otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      this.errorMsg.set('Please enter the 6-digit OTP sent to your mobile.');
      return;
    }
    if (!this.authService.verifyOtp(this.mobileNumber, cleanOtp)) {
      this.errorMsg.set('Invalid OTP. Please check and try again.');
      return;
    }

    this.clearMessages();
    this.clearTimer();
    this.authService.login(this.mobileNumber, this.password, this.selectedRole);
    this.router.navigate(['/dashboard']);
  }

  onResendOtp(target: 'login' | 'forgot'): void {
    if (this.resendSeconds() > 0) return;
    const mobile = target === 'login' ? this.mobileNumber : this.forgotMobile;
    const cleanMobile = this.normalizeMobile(mobile);
    if (cleanMobile.length !== 10) return;

    this.errorMsg.set('');
    const generatedOtp = this.authService.sendOtp(cleanMobile);
    this.startResendCooldown();
    this.infoMsg.set(
      `New OTP sent to +91 ${this.maskMobile(cleanMobile)} (Demo OTP: ${generatedOtp})`,
    );
  }

  backToCredentials(): void {
    this.clearTimer();
    this.clearMessages();
    this.otp = '';
    this.forgotOtpSent.set(false);
    this.step.set('credentials');
  }

  openForgotPassword(): void {
    this.clearTimer();
    this.clearMessages();
    const current = this.normalizeMobile(this.mobileNumber);
    this.forgotMobile = current.length === 10 ? current : '';
    this.forgotOtp = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.forgotOtpSent.set(false);
    this.step.set('forgot');
  }

  onSendForgotOtp(): void {
    const cleanMobile = this.normalizeMobile(this.forgotMobile);
    if (cleanMobile.length !== 10) {
      this.errorMsg.set('Please enter a valid 10-digit registered mobile number.');
      return;
    }

    this.forgotMobile = cleanMobile;
    this.clearMessages();
    const generatedOtp = this.authService.sendOtp(cleanMobile);
    this.forgotOtpSent.set(true);
    this.startResendCooldown();
    this.infoMsg.set(
      `Reset OTP sent to +91 ${this.maskMobile(cleanMobile)} (Demo OTP: ${generatedOtp})`,
    );
  }

  onResetPassword(): void {
    const cleanOtp = this.forgotOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      this.errorMsg.set('Please enter the 6-digit OTP.');
      return;
    }
    if (this.newPassword.length < 6) {
      this.errorMsg.set('New password must be at least 6 characters.');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.errorMsg.set('Passwords do not match.');
      return;
    }
    if (!this.authService.resetPassword(this.forgotMobile, cleanOtp, this.newPassword)) {
      this.errorMsg.set('Invalid OTP. Please check and try again.');
      return;
    }

    this.clearTimer();
    this.clearMessages();
    this.mobileNumber = this.forgotMobile;
    this.password = '';
    this.forgotOtpSent.set(false);
    this.step.set('credentials');
    this.successMsg.set('Password reset successfully. Please sign in with your new password.');
  }

  maskMobile(mobile: string): string {
    const clean = this.normalizeMobile(mobile);
    if (clean.length < 4) return clean;
    return `******${clean.slice(-4)}`;
  }

  private normalizeMobile(value: string): string {
    return value.replace(/\D/g, '').slice(-10);
  }

  private clearMessages(): void {
    this.errorMsg.set('');
    this.infoMsg.set('');
    this.successMsg.set('');
  }

  private startResendCooldown(): void {
    this.clearTimer();
    this.resendSeconds.set(30);
    this.timerId = setInterval(() => {
      const next = this.resendSeconds() - 1;
      if (next <= 0) {
        this.resendSeconds.set(0);
        this.clearTimer();
      } else {
        this.resendSeconds.set(next);
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
