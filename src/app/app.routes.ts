import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';
import { LoginComponent } from './features/auth/login/login.component';
import { LayoutComponent } from './features/layout/layout.component';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'] },
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'centres/add',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager'] },
        loadComponent: () =>
          import('./features/centres/add-centre.component').then((m) => m.AddCentreComponent),
      },
      {
        path: 'centres',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager'] },
        loadComponent: () =>
          import('./features/centres/centres.component').then((m) => m.CentresComponent),
      },
      {
        path: 'attendance',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'] },
        loadComponent: () =>
          import('./features/attendance/attendance.component').then((m) => m.AttendanceComponent),
      },
      {
        path: 'reports',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'], reportType: 'operational' },
        loadComponent: () =>
          import('./features/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'reports/dashboard',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager', 'Field Supervisor', 'Viewer'], reportType: 'dashboard' },
        loadComponent: () =>
          import('./features/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'reports/expense',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager', 'Viewer'], reportType: 'expense' },
        loadComponent: () =>
          import('./features/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'reports/auditor',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager', 'Viewer'], reportType: 'auditor' },
        loadComponent: () =>
          import('./features/reports/reports.component').then((m) => m.ReportsComponent),
      },
      {
        path: 'users/add',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager'] },
        loadComponent: () =>
          import('./features/users/add-user.component').then((m) => m.AddUserComponent),
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin', 'Centre Manager'] },
        loadComponent: () =>
          import('./features/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'roles',
        canActivate: [roleGuard],
        data: { roles: ['Super Admin'] },
        loadComponent: () =>
          import('./features/roles/roles.component').then((m) => m.RolesComponent),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
