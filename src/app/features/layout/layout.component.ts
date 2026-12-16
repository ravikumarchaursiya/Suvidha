import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { APP_CONFIG } from '../../core/config/app-version';
import { findActiveNavItem, getNavItemsForRole, hasRouteAccess, NavItem, UserRole } from '../../core/config/navigation.config';
import { AppFooterComponent } from '../../shared/components/app-footer/app-footer.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    AppFooterComponent,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class LayoutComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly config = APP_CONFIG;
  readonly logoUrl = 'assets/images/logo.jpeg';

  readonly sidebarOpen = signal(true);
  readonly navItems = computed(() => getNavItemsForRole(this.authService.userRole()));

  readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { initialValue: this.router.url },
  );

  readonly activeNavItem = computed<NavItem | null>(() => findActiveNavItem(this.currentUrl()));

  readonly currentPath = computed(() => this.currentUrl().split('?')[0] || '/dashboard');

  getMatIcon(icon: string): string {
    const map: Record<string, string> = {
      dashboard: 'dashboard',
      centres: 'apartment',
      attendance: 'fact_check',
      reports: 'assessment',
      users: 'group',
      roles: 'admin_panel_settings',
      'dashboard-report': 'analytics',
      'expense-report': 'receipt_long',
      'auditor-report': 'policy',
    };
    return map[icon] ?? 'circle';
  }

  onRoleSwitch(newRole: UserRole): void {
    this.authService.switchRole(newRole);
    if (!hasRouteAccess(newRole, this.router.url)) {
      this.router.navigate(['/dashboard']);
    }
  }
}
