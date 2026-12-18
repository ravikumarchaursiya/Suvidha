import { TranslatePipe } from '../../core/config/locale';
import { inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { UserStore } from '../users/store';
import { AuthService } from '../../core/auth/auth.service';
import { Centre, CentreStore } from './store';
import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import {
  FilterState,
  SmoothFilterBarComponent,
} from '../../shared/components/smooth-filter-bar/smooth-filter-bar.component';

@Component({
  selector: 'app-centres',
  standalone: true,
  imports: [
    TranslatePipe,
    RouterLink,
    MatTableModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    SmoothFilterBarComponent,
  ],
  templateUrl: './centres.component.html',
  styleUrl: './centres.component.scss',
})
export class CentresComponent {
  readonly directory = inject(UserStore);
  readonly auth = inject(AuthService);
  readonly selected = signal<Centre|null>(null);
  readonly staff = computed(()=>this.directory.users().filter(person=>person.centre===this.selected()?.name));
  readonly displayedColumns = ['id', 'name', 'region', 'manager', 'occupancy', 'status'];
  readonly centres = inject(CentreStore).centres;
  readonly filters = signal<FilterState>({ search: '', status: 'ALL', region: 'ALL' });

  readonly filteredCentres = computed(() => {
    const f = this.filters();
    return this.centres().filter((c) => {
      const matchesSearch =
        !f.search ||
        c.name.toLowerCase().includes(f.search) ||
        c.manager.toLowerCase().includes(f.search) ||
        c.id.toLowerCase().includes(f.search);
      const matchesStatus = f.status === 'ALL' || c.status === f.status;
      const matchesRegion = f.region === 'ALL' || c.region === f.region;
      return matchesSearch && matchesStatus && matchesRegion;
    });
  });
}
