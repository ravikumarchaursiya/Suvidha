import { TranslatePipe } from '../../core/config/locale';
import { inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CentreStore } from './store';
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
  selector: 'app-add-centres',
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
  templateUrl: './add-centre.component.html',
  styleUrl: './centres.component.scss',
})
export class AddCentreComponent {
  readonly centres = inject(CentreStore).centres;
  private router = inject(Router);
  error = '';
  newName = '';
  newRegion = 'West';
  newManager = '';
  newCapacity = 120;

  addCentre(): void {
    if (!this.newName.trim() || !this.newManager.trim()) return;
    if (
      this.centres().some((item) => item.name.toLowerCase() === this.newName.trim().toLowerCase())
    ) {
      this.error = 'This centre name already exists.';
      return;
    }
    const nextId = `CTR-00${this.centres().length + 1}`;
    const next = [
      {
        id: nextId,
        name: this.newName.trim(),
        region: this.newRegion,
        manager: this.newManager.trim(),
        capacity: this.newCapacity || 100,
        enrolled: 0,
        status: 'Active',
      },
      ...this.centres(),
    ] as const;
    try {
      localStorage.setItem('suvidha.centres', JSON.stringify(next));
    } catch {
      this.error = 'Unable to save on this device.';
      return;
    }
    this.centres.set([...next]);
    this.router.navigateByUrl('/centres');
  }
}
