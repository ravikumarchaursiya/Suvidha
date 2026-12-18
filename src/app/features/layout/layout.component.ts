import { PageSearchComponent } from './page-search.component';
import { LanguageSwitcherComponent } from '../../shared/components/language-switcher';
import { TranslatePipe } from '../../core/config/locale';

import { BreakpointObserver } from '@angular/cdk/layout';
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
import {
  findActiveNavItem,
  getNavItemsForRole,
  hasRouteAccess,
  NavItem,
  UserRole,
} from '../../core/config/navigation.config';
import { AppFooterComponent } from '../../shared/components/app-footer/app-footer.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    PageSearchComponent,
    LanguageSwitcherComponent,
    TranslatePipe,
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

  private readonly breakpoints = inject(BreakpointObserver);
  private readonly compactQuery = '(max-width: 860px)';
  readonly compact = toSignal(
    this.breakpoints.observe(this.compactQuery).pipe(map((result) => result.matches)),
    { initialValue: this.breakpoints.isMatched(this.compactQuery) },
  );
  readonly drawerOpen = signal(false);
  readonly opened = computed(() => (this.compact() ? this.drawerOpen() : this.sidebarOpen()));
  readonly loading = computed(() => {
    const navigation = this.router.currentNavigation();
    if (!navigation) return false;
    return ['/users', '/roles', '/reports', '/attendance', '/centres'].some((path) =>
      navigation.initialUrl.toString().startsWith(path),
    );
  });

  toggleSidebar() {
    if (this.compact()) this.drawerOpen.update((open) => !open);
    else this.sidebarOpen.update((open) => !open);
  }

  readonly sidebarOpen = signal(true);
  readonly groups = [
    { title: 'Core', ids: ['dashboard', 'attendance'] },
    { title: 'Management', ids: ['users', 'centres', 'roles'] },
    { title: 'Reports', ids: ['reports', 'dashboard-report', 'expense-report', 'auditor-report'] },
  ];
  itemsFor(ids: string[]) {
    return this.navItems().filter((item) => ids.includes(item.id));
  }
  readonly navItems = computed(() => getNavItemsForRole(this.authService.userRole()));

  readonly guideSteps = computed(()=>{
    const role=this.authService.userRole();
    const steps=[];
    if(role==='Super Admin' || role==='Centre Manager') steps.push({path:'/centres',title:'Manage Centres',hint:'Open a centre to view or add staff.'});
    let hint='Check in and review your hours.';
    if(role==='Super Admin') hint='Mark attendance and export a centre summary.';
    steps.push({path:'/attendance',title:'Attendance',hint});
    steps.push({path:'/reports',title:'Reports',hint:'Filter and export sample reports.'});
    return steps;
  });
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

  readonly childLabel = computed(() => {
    if (this.currentPath() === '/users/add') return 'Add User';
    if (this.currentPath() === '/centres/add') return 'Add Centre';
    return '';
  });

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
