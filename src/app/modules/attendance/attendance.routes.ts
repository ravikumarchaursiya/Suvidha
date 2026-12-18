import { Routes } from '@angular/router';

export const ATTENDANCE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/attendance-dashboard/attendance-dashboard.component').then(
        (m) => m.AttendanceDashboardComponent,
      ),
  },
];
