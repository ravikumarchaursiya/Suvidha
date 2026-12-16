import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, scan, startWith, switchMap } from 'rxjs';

import {
  CentreOption,
  DashboardFilters,
  DashboardService,
  DashboardStats,
  Period,
} from '../../service/DashboardService';
import { CentreSelectComponent } from '../centre-select.components';

interface Tile {
  id: string;
  label: string;
  value: string;
  icon: string; // file name in /assets/icons (without .svg)
  sub?: { label: string; value: string }[];
  note?: string;
  share?: number; // % of total, for the people-served breakdown
}

type State =
  | { status: 'loading'; data?: DashboardStats; at?: number }
  | { status: 'ready'; data: DashboardStats; at: number }
  | { status: 'error'; data?: DashboardStats; at?: number };

interface Request {
  filters: DashboardFilters;
  force: boolean; // true = bypass the cache (Refresh)
}

// Created once, not on every change-detection pass.
const nf = new Intl.NumberFormat('en-IN');
const nf1 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });

const DEFAULT_FILTERS: DashboardFilters = { centre: 'all', period: 'this-month' };

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CentreSelectComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly api = inject(DashboardService);

  readonly periods: { id: Period; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'this-week', label: 'This Week' },
    { id: 'this-month', label: 'This Month' },
    { id: 'this-year', label: 'This Year' },
  ];

  readonly centres = toSignal(this.api.centres(), {
    initialValue: [{ id: 'all', name: 'All Center' }] as CentreOption[],
  });

  /** Filters apply instantly. Responses are cached and stale requests are cancelled, so this is cheap. */
  private readonly request = signal<Request>({ filters: { ...DEFAULT_FILTERS }, force: false });
  readonly filters = computed(() => this.request().filters);
  readonly isDefault = computed(
    () =>
      this.filters().centre === DEFAULT_FILTERS.centre &&
      this.filters().period === DEFAULT_FILTERS.period,
  );
  readonly periodIndex = computed(() =>
    Math.max(0, this.periods.findIndex((p) => p.id === this.filters().period)),
  );

  /**
   * switchMap cancels the previous request if filters change mid-flight.
   * scan keeps the last good data on screen while a refresh is loading or has failed.
   */
  readonly state = toSignal(
    toObservable(this.request).pipe(
      switchMap(({ filters, force }) =>
        this.api.stats(filters, force).pipe(
          map((r): State => ({ status: 'ready', data: r.data, at: r.at })),
          catchError(() => of<State>({ status: 'error' })),
          startWith<State>({ status: 'loading' }),
        ),
      ),
      scan<State, State>((prev, next) =>
        next.status === 'ready' ? next : ({ ...next, data: prev.data, at: prev.at } as State),
      ),
    ),
    { initialValue: { status: 'loading' } as State },
  );

  readonly isInitialLoad = computed(() => !this.state().data);
  readonly isRefreshing = computed(() => this.state().status === 'loading' && !!this.state().data);
  readonly isBusy = computed(() => this.state().status === 'loading');
  readonly hasError = computed(() => this.state().status === 'error');

  readonly updatedLabel = computed(() => {
    const at = this.state().at;
    return at ? `Updated ${timeFmt.format(at)}` : '';
  });

  readonly skeleton = {
    kpis: Array.from({ length: 4 }),
    resources: Array.from({ length: 3 }),
    served: Array.from({ length: 4 }),
  };

  // --- Cleanliness score ---
  readonly score = computed(() => this.state().data?.cleanlinessScore ?? 0);
  readonly scoreText = computed(() => this.score().toFixed(2));
  /** 0–100 position on the gauge ring. */
  readonly scorePct = computed(() => Math.min(100, Math.max(0, (this.score() / 5) * 100)));
  /** Fill percentage per star, so 3.94 draws a nearly full 4th star. */
  readonly stars = computed(() =>
    [0, 1, 2, 3, 4].map((i) => Math.round(Math.min(1, Math.max(0, this.score() - i)) * 100)),
  );

  // --- Headline numbers ---
  readonly kpis = computed<Tile[]>(() => {
    const d = this.state().data;
    if (!d) return [];
    return [
      { id: 'centres', label: 'Active Centres', value: nf.format(d.activeCentres), icon: 'centre' },
      { id: 'staff', label: 'Total Employees', value: nf.format(d.totalEmployees), icon: 'employees' },
      { id: 'benefited', label: 'People Benefited', value: nf.format(d.peopleBenefited), icon: 'people' },
      {
        id: 'passholders',
        label: 'Primary Passholders',
        value: nf.format(d.passholders.primary),
        icon: 'pass',
        sub: [
          { label: 'Inactive', value: nf.format(d.passholders.inactive) },
          { label: 'Disabled', value: nf.format(d.passholders.disabled) },
        ],
      },
    ];
  });

  // --- Money ---
  readonly money = computed(() => {
    const d = this.state().data;
    if (!d) return null;
    const net = d.revenue - d.expense;
    return {
      revenue: inr.format(d.revenue),
      expense: inr.format(d.expense),
      net: inr.format(net),
      netNegative: net < 0,
      expensePct: d.revenue > 0 ? Math.min(100, Math.round((d.expense / d.revenue) * 100)) : 0,
    };
  });

  // --- Water and energy ---
  readonly resources = computed<Tile[]>(() => {
    const d = this.state().data;
    if (!d) return [];
    return [
      { id: 'water-saved', label: 'Water Saved', value: `${nf1.format(d.waterSavedL)} L`, icon: 'water-saved' },
      { id: 'water-recycled', label: 'Water Recycled', value: `${nf1.format(d.waterRecycledL)} L`, icon: 'water-recycled' },
      { id: 'energy', label: 'Energy Saved', value: `${nf2.format(d.energySavedKw)} kW`, icon: 'energy' },
    ];
  });

  // --- People served ---
  readonly peopleServedTotal = computed(() => {
    const d = this.state().data;
    return d ? nf.format(d.peopleServed.total) : '';
  });

  readonly served = computed<Tile[]>(() => {
    const p = this.state().data?.peopleServed;
    if (!p) return [];
    const pct = (n: number) => (p.total > 0 ? (n / p.total) * 100 : 0);
    return [
      { id: 'toilets', label: 'Toilets', value: nf.format(p.toilets), icon: 'toilet', share: pct(p.toilets) },
      { id: 'laundry', label: 'Laundry', value: nf.format(p.laundry), icon: 'laundry', share: pct(p.laundry) },
      { id: 'showers', label: 'Showers', value: nf.format(p.showers), icon: 'shower', share: pct(p.showers) },
      {
        id: 'water',
        label: 'Drinking water',
        value: nf.format(p.drinkingWater.count),
        icon: 'bottle',
        share: pct(p.drinkingWater.count),
        note: `${nf.format(p.drinkingWater.liters)} Liters`,
      },
    ];
  });

  formatShare(share: number | undefined): string {
    return share == null ? '' : `${nf1.format(share)}%`;
  }

  // --- Actions ---
  setCentre(centre: string): void {
    this.request.update((r) => ({ filters: { ...r.filters, centre }, force: false }));
  }

  setPeriod(period: Period): void {
    this.request.update((r) => ({ filters: { ...r.filters, period }, force: false }));
  }

  reset(): void {
    this.request.set({ filters: { ...DEFAULT_FILTERS }, force: false });
  }

  /** Re-fetch the current view, skipping the cache. Also used by the error banner's Retry. */
  refresh(): void {
    this.request.update((r) => ({ filters: { ...r.filters }, force: true }));
  }
}