import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { ALL_ROLES, UserRole } from '../../core/config/navigation.config';
import { FilterState, SmoothFilterBarComponent } from '../../shared/components/smooth-filter-bar/smooth-filter-bar.component';

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  centre: string;
  status: 'Active' | 'Inactive';
}

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    FormsModule,
    MatTableModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    SmoothFilterBarComponent,
  ],
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  readonly displayedColumns = ['id', 'name', 'email', 'role', 'centre', 'status'];
  readonly roles = ALL_ROLES;
  readonly showForm = signal(false);
  readonly filters = signal<FilterState>({ search: '', status: 'ALL', region: 'ALL' });

  newName = '';
  newEmail = '';
  newRole: UserRole = 'Field Supervisor';
  newCentre = 'Mumbai Central Hub';

  readonly users = signal<UserRecord[]>([
    { id: 'USR-1042', name: 'Ananya Sharma', email: 'ananya.sharma@hul.com', role: 'Super Admin', centre: 'All Centres (HQ)', status: 'Active' },
    { id: 'USR-1043', name: 'Rohan Deshmukh', email: 'rohan.d@hul.com', role: 'Centre Manager', centre: 'Mumbai Central Hub', status: 'Active' },
    { id: 'USR-1044', name: 'Priya Nair', email: 'priya.nair@hul.com', role: 'Field Supervisor', centre: 'Pune East Kendra', status: 'Active' },
    { id: 'USR-1045', name: 'Amit Verma', email: 'amit.verma@hul.com', role: 'Viewer', centre: 'Delhi NCR Dwarka', status: 'Inactive' },
  ]);

  readonly filteredUsers = computed(() => {
    const f = this.filters();
    return this.users().filter((u) => {
      const matchesSearch =
        !f.search ||
        u.name.toLowerCase().includes(f.search) ||
        u.email.toLowerCase().includes(f.search) ||
        u.centre.toLowerCase().includes(f.search);
      const matchesStatus = f.status === 'ALL' || u.status === f.status;
      return matchesSearch && matchesStatus;
    });
  });

  addUser(): void {
    if (!this.newName.trim() || !this.newEmail.trim()) return;
    const nextId = `USR-${1042 + this.users().length}`;
    this.users.update((list) => [
      {
        id: nextId,
        name: this.newName.trim(),
        email: this.newEmail.trim(),
        role: this.newRole,
        centre: this.newCentre.trim() || 'Mumbai Central Hub',
        status: 'Active',
      },
      ...list,
    ]);
    this.newName = '';
    this.newEmail = '';
    this.showForm.set(false);
  }
}
