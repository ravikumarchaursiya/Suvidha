import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { FilterState, SmoothFilterBarComponent } from '../../shared/components/smooth-filter-bar/smooth-filter-bar.component';

type AttendanceStatus = 'Present' | 'Absent' | 'Late';

interface AttendanceRecord {
  id: string;
  name: string;
  centre: string;
  shift: string;
  status: AttendanceStatus;
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [
    FormsModule,
    MatCardModule,
    MatTableModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    SmoothFilterBarComponent,
  ],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
})
export class AttendanceComponent {
  readonly displayedColumns = ['id', 'name', 'centre', 'shift', 'status', 'actions'];
  selectedDate = '2026-12-16';
  readonly filters = signal<FilterState>({ search: '', status: 'ALL', region: 'ALL' });

  readonly records = signal<AttendanceRecord[]>([
    { id: 'ATT-01', name: 'Rohan Deshmukh', centre: 'Mumbai Central Hub', shift: 'Morning (08:00 - 16:00)', status: 'Present' },
    { id: 'ATT-02', name: 'Sneha Kulkarni', centre: 'Pune East Kendra', shift: 'Morning (08:00 - 16:00)', status: 'Present' },
    { id: 'ATT-03', name: 'Vikram Mehta', centre: 'Delhi NCR Dwarka', shift: 'General (09:00 - 17:00)', status: 'Late' },
    { id: 'ATT-04', name: 'Kavitha Nair', centre: 'Chennai Adyar Centre', shift: 'Morning (08:00 - 16:00)', status: 'Absent' },
  ]);

  readonly filteredRecords = computed(() => {
    const f = this.filters();
    return this.records().filter((r) => {
      const matchesSearch =
        !f.search ||
        r.name.toLowerCase().includes(f.search) ||
        r.centre.toLowerCase().includes(f.search);
      const matchesStatus = f.status === 'ALL' || r.status === f.status;
      return matchesSearch && matchesStatus;
    });
  });

  readonly counts = computed(() => {
    const list = this.records();
    return {
      present: list.filter((r) => r.status === 'Present').length,
      late: list.filter((r) => r.status === 'Late').length,
      absent: list.filter((r) => r.status === 'Absent').length,
    };
  });

  setStatus(id: string, status: AttendanceStatus): void {
    this.records.update((list) =>
      list.map((r) => (r.id === id ? { ...r, status } : r))
    );
  }
}
