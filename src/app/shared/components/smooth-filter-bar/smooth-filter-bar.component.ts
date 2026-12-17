import { TranslatePipe } from '../../../core/config/locale';
import {
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { distinctUntilChanged } from 'rxjs';

export interface FilterState {
  search: string;
  status: string;
  region: string;
}

@Component({
  selector: 'app-smooth-filter-bar',
  standalone: true,
  imports: [
    TranslatePipe,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './smooth-filter-bar.component.html',
  styleUrl: './smooth-filter-bar.component.scss',
})
export class SmoothFilterBarComponent {
  private readonly destroyRef = inject(DestroyRef);

  @Input() searchPlaceholder = 'Search records...';
  @Input() statusOptions: string[] = [];
  @Input() regionOptions: string[] = [];

  @Output() filterChange = new EventEmitter<FilterState>();

  readonly searchQuery = signal('');
  readonly selectedStatus = signal('ALL');
  readonly selectedRegion = signal('ALL');

  readonly hasActiveFilters = computed(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.selectedStatus() !== 'ALL' ||
      this.selectedRegion() !== 'ALL',
  );

  private readonly filterState = computed<FilterState>(() => ({
    search: this.searchQuery().trim().toLowerCase(),
    status: this.selectedStatus(),
    region: this.selectedRegion(),
  }));

  constructor() {
    toObservable(this.filterState)
      .pipe(
        distinctUntilChanged(
          (a, b) => a.search === b.search && a.status === b.status && a.region === b.region,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => this.filterChange.emit(state));
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.searchQuery.set('');
  }

  resetAll(): void {
    this.searchQuery.set('');
    this.selectedStatus.set('ALL');
    this.selectedRegion.set('ALL');
  }
}
