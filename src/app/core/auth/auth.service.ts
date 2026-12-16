import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ALL_ROLES, UserRole } from '../config/navigation.config';

export interface AuthUser {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  role: UserRole;
  centre: string;
  avatarInitials: string;
}

const STORAGE_KEY = 'Suvidha_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);

  private readonly _currentUser = signal<AuthUser | null>(this.loadStoredUser());

  private readonly _pendingOtps = new Map<string, string>();
  private readonly _passwords = new Map<string, string>();

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);
  readonly userRole = computed<UserRole | null>(() => this._currentUser()?.role ?? null);
  readonly availableRoles = ALL_ROLES;

  sendOtp(mobile: string): string {
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    this._pendingOtps.set(cleanMobile, otp);
    return otp;
  }

  verifyOtp(mobile: string, otp: string): boolean {
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const expected = this._pendingOtps.get(cleanMobile);
    if (!expected || expected !== otp.trim()) {
      return false;
    }
    this._pendingOtps.delete(cleanMobile);
    return true;
  }

  validateCredentials(mobile: string, password: string): boolean {
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const savedPassword = this._passwords.get(cleanMobile);
    if (savedPassword !== undefined) {
      return savedPassword === password;
    }
    return cleanMobile.length === 10 && password.trim().length > 0;
  }

  resetPassword(mobile: string, otp: string, newPassword: string): boolean {
    if (!this.verifyOtp(mobile, otp)) {
      return false;
    }
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    this._passwords.set(cleanMobile, newPassword);
    return true;
  }

  login(mobile: string, _password: string, role: UserRole = 'Super Admin'): boolean {
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10) || '9876543210';
    const isDemoDefault = cleanMobile === '9876543210';
    const formattedName = isDemoDefault ? 'Ananya Sharma' : `User ${cleanMobile.slice(-4)}`;
    const initials = isDemoDefault ? 'AS' : cleanMobile.slice(-2);

    const user: AuthUser = {
      id: 'USR-1042',
      name: formattedName,
      mobile: cleanMobile,
      email: 'ananya.sharma@hul.com',
      role,
      centre: role === 'Super Admin' ? 'All Centres (HQ)' : 'Mumbai Central Hub',
      avatarInitials: initials,
    };

    this._currentUser.set(user);
    this.saveUser(user);
    return true;
  }

  switchRole(role: UserRole): void {
    const current = this._currentUser();
    if (!current) return;
    const updated: AuthUser = {
      ...current,
      role,
      centre: role === 'Super Admin' ? 'All Centres (HQ)' : 'Mumbai Central Hub',
    };
    this._currentUser.set(updated);
    this.saveUser(updated);
  }

  logout(): void {
    this._currentUser.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    this.router.navigate(['/login']);
  }

  private loadStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }

  private saveUser(user: AuthUser): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } catch {
      // ignore storage errors
    }
  }
}
