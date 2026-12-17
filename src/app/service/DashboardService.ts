import { Injectable } from '@angular/core';
import { Observable, delay, map, of, shareReplay } from 'rxjs';
import { CENTRES, buildStats } from '../core/auth/mockApiInterceptor';

export type Period = 'today' | 'this-week' | 'this-month' | 'this-year';

export interface DashboardFilters {
  centre: string; // 'all' or a centre id
  period: Period;
}

export interface CentreOption {
  id: string;
  name: string;
}

export interface DashboardStats {
  cleanlinessScore: number;
  activeCentres: number;
  totalEmployees: number;
  peopleBenefited: number;
  passholders: { primary: number; inactive: number; disabled: number };
  revenue: number; // INR
  expense: number; // INR
  waterSavedL: number;
  waterRecycledL: number;
  energySavedKw: number;
  peopleServed: {
    total: number;
    laundry: number;
    toilets: number;
    showers: number;
    drinkingWater: { count: number; liters: number };
  };
}

/** Stats plus the moment they were actually fetched (not when they were shown). */
export interface StatsResult {
  data: DashboardStats;
  at: number;
}

const CACHE_TTL_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly cache = new Map<string, { at: number; stream$: Observable<StatsResult> }>();

  stats(filters: DashboardFilters, force = false): Observable<StatsResult> {
    const key = `${filters.centre}|${filters.period}`;
    if (force) this.cache.delete(key);

    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.stream$;

    const stream$ = of(buildStats(filters.centre, filters.period)).pipe(
      delay(500),
      map((data): StatsResult => ({ data, at: Date.now() })),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.cache.set(key, { at: Date.now(), stream$ });
    return stream$;
  }

  centres(): Observable<CentreOption[]> {
    const all: CentreOption = { id: 'all', name: 'All Center' };
    return of(CENTRES).pipe(
      delay(300),
      map((list) => [all, ...list]),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }
}