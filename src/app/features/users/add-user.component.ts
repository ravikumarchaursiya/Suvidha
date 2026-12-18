import { TranslatePipe } from '../../core/config/locale';
import { inject } from '@angular/core';
import { CentreStore } from '../centres/store';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserStore } from './store';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

@Component({
  selector: 'app-add-users',
  standalone: true,
  imports: [
    TranslatePipe,
    FormsModule,
    MatTableModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    RouterLink,
  ],
  templateUrl: './add-user.component.html',
  styleUrl: './users.component.scss',
})
export class AddUserComponent {
  readonly users = inject(UserStore).users;
  readonly roles = inject(UserStore).availableRoles();
  private router = inject(Router);
  error = '';
  newName = '';
  newEmail = '';
  newRole: string = 'Field Supervisor';
  readonly centres = inject(CentreStore).centres;
  private readonly requestedCentre = inject(ActivatedRoute).snapshot.queryParamMap.get('centre');
  newCentre = this.centres().find(centre=>centre.id===this.requestedCentre)?.name || 'Mumbai Central Hub';

  addUser(): void {
    if (!this.newName.trim() || !this.newEmail.trim()) return;
    if (
      this.users().some((item) => item.email.toLowerCase() === this.newEmail.trim().toLowerCase())
    ) {
      this.error = 'This email already exists.';
      return;
    }
    const nextId = `USR-${1042 + this.users().length}`;
    const next = [
      {
        id: nextId,
        created: new Date().toLocaleDateString('sv-SE'),
        name: this.newName.trim(),
        email: this.newEmail.trim(),
        role: this.newRole,
        centre: this.newCentre.trim() || 'Mumbai Central Hub',
        status: 'Active',
      },
      ...this.users(),
    ] as const;
    try {
      localStorage.setItem('suvidha.users', JSON.stringify(next));
    } catch {
      this.error = 'Unable to save on this device.';
      return;
    }
    this.users.set([...next]);
    this.router.navigateByUrl('/users');
  }
}
