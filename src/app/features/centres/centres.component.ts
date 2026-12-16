import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { FilterState, SmoothFilterBarComponent } from '../../shared/components/smooth-filter-bar/smooth-filter-bar.component';

interface Centre {
  id: string;
  name: string;
  region: string;
  manager: string;
  capacity: number;
  enrolled: number;
  status: 'Active' | 'Maintenance' | 'Planned';
}

@Component({
  selector: 'app-centres',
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
  templateUrl: './centres.component.html',
  styleUrl: './centres.component.scss',
})
export class CentresComponent {
  readonly displayedColumns = ['id', 'name', 'region', 'manager', 'occupancy', 'status'];
  readonly showForm = signal(false);
  readonly filters = signal<FilterState>({ search: '', status: 'ALL', region: 'ALL' });

  newName = '';
  newRegion = 'West';
  newManager = '';
  newCapacity = 120;

  readonly centres = signal<Centre[]>([
    { id: 'CTR-001', name: 'Mumbai Central Hub', region: 'West', manager: 'Rohan Deshmukh', capacity: 150, enrolled: 138, status: 'Active' },
    { id: 'CTR-002', name: 'Pune East Kendra', region: 'West', manager: 'Sneha Kulkarni', capacity: 120, enrolled: 104, status: 'Active' },
    { id: 'CTR-003', name: 'Delhi NCR Dwarka', region: 'North', manager: 'Vikram Mehta', capacity: 180, enrolled: 162, status: 'Active' },
    { id: 'CTR-004', name: 'Chennai Adyar Centre', region: 'South', manager: 'Kavitha Nair', capacity: 100, enrolled: 64, status: 'Maintenance' },
    { id: 'CTR-005', name: 'Kolkata Salt Lake', region: 'East', manager: 'Arjun Sen', capacity: 140, enrolled: 0, status: 'Planned' },
  ]);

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

  addCentre(): void {
    if (!this.newName.trim() || !this.newManager.trim()) return;
    const nextId = `CTR-00${this.centres().length + 1}`;
    this.centres.update((list) => [
      {
        id: nextId,
        name: this.newName.trim(),
        region: this.newRegion,
        manager: this.newManager.trim(),
        capacity: this.newCapacity || 100,
        enrolled: 0,
        status: 'Active',
      },
      ...list,
    ]);
    this.newName = '';
    this.newManager = '';
    this.showForm.set(false);
  }
}
