import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, throwError } from 'rxjs';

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

// TODO: point these at your real endpoints.
const STATS_URL = '/api/dashboard/stats';
const CENTRES_URL = '/api/centres/options';

const CACHE_TTL_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, { at: number; stream$: Observable<StatsResult> }>();

  /**
   * Same filters within 60s reuse one response (switching back and forth is instant),
   * and concurrent subscribers share a single HTTP call. `force` skips the cache (Refresh button).
   */
  stats(filters: DashboardFilters, force = false): Observable<StatsResult> {
    const key = `${filters.centre}|${filters.period}`;
    if (force) this.cache.delete(key);

    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.stream$;

    const params = new HttpParams().set('centre', filters.centre).set('period', filters.period);
    const stream$ = this.http.get<DashboardStats>(STATS_URL, { params }).pipe(
      map((data): StatsResult => ({ data, at: Date.now() })),
      catchError((err) => {
        this.cache.delete(key); // never cache failures
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.cache.set(key, { at: Date.now(), stream$ });
    return stream$;
  }

  centres(): Observable<CentreOption[]> {
    const all: CentreOption = { id: 'all', name: 'All Center' };
    return this.http.get<CentreOption[]>(CENTRES_URL).pipe(
      map((list) => [all, ...list]),
      // If the call fails, the picker still works with "All Center" instead of crashing the page.
      catchError(() => of([all])),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }
}