import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTableModule } from '@angular/material/table';
import { ALL_ROLES, UserRole } from '../../core/config/navigation.config';

interface PermissionRow {
  module: string;
  description: string;
  permissions: Record<UserRole, boolean>;
}

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [MatCardModule, MatTableModule, MatCheckboxModule],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent {
  readonly roles = ALL_ROLES;
  readonly displayedColumns = ['module', ...ALL_ROLES];
  readonly savedNotice = signal(false);

  readonly matrix = signal<PermissionRow[]>([
    {
      module: 'Dashboard Analytics',
      description: 'View KPI cards and interactive operational charts',
      permissions: { 'Super Admin': true, 'Centre Manager': true, 'Field Supervisor': true, Viewer: true },
    },
    {
      module: 'Centre Management',
      description: 'Create, edit, and monitor Suvidha centres',
      permissions: { 'Super Admin': true, 'Centre Manager': true, 'Field Supervisor': false, Viewer: false },
    },
    {
      module: 'Attendance Tracking',
      description: 'Mark daily attendance and manage shifts',
      permissions: { 'Super Admin': true, 'Centre Manager': true, 'Field Supervisor': true, Viewer: false },
    },
    {
      module: 'Reports & Export',
      description: 'Generate and export CSV/PDF operational reports',
      permissions: { 'Super Admin': true, 'Centre Manager': true, 'Field Supervisor': true, Viewer: true },
    },
    {
      module: 'User Directory',
      description: 'Invite users and assign centre roles',
      permissions: { 'Super Admin': true, 'Centre Manager': true, 'Field Supervisor': false, Viewer: false },
    },
    {
      module: 'Role & Permission Matrix',
      description: 'Modify system-wide role permissions',
      permissions: { 'Super Admin': true, 'Centre Manager': false, 'Field Supervisor': false, Viewer: false },
    },
  ]);

  togglePermission(moduleName: string, role: UserRole): void {
    if (role === 'Super Admin') return;
    this.matrix.update((rows) =>
      rows.map((r) =>
        r.module === moduleName
          ? { ...r, permissions: { ...r.permissions, [role]: !r.permissions[role] } }
          : r
      )
    );
    this.savedNotice.set(true);
    setTimeout(() => this.savedNotice.set(false), 1800);
  }
}
