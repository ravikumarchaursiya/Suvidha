import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { delay, of } from 'rxjs';
import { CentreOption, DashboardStats, Period } from '../../service/DashboardService';

/**
 * Dev-only fake backend. Set to false once the real API is ready.
 * It is also ignored in production builds (see app.config.ts).
 */
export const USE_MOCK_API = true;

const PERIOD_FACTOR: Record<Period, number> = {
  today: 0.04,
  'this-week': 0.25,
  'this-month': 1,
  'this-year': 11,
};

export const CENTRES: CentreOption[] = Array.from({ length: 12 }, (_, i) => ({
  id: `c${i + 1}`,
  name: `Centre ${String(i + 1).padStart(2, '0')}`,
}));

function hash(s: string): number {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
}

/** Monthly figures for "All Center" are the ones from the original dashboard; others scale from them. */
export function buildStats(centre: string, period: Period): DashboardStats {
  const isAll = centre === 'all';
  const share = isAll ? 1 : (0.5 + (hash(centre) % 100) / 100) / 26; // a centre's slice of the whole
  const f = share * PERIOD_FACTOR[period];

  const whole = (n: number) => Math.round(n * f);
  const dec = (n: number, d: number) => Number((n * f).toFixed(d));

  const laundry = whole(17290);
  const toilets = whole(135717);
  const showers = whole(781);
  const water = whole(356);

  return {
    cleanlinessScore: isAll ? 3.94 : Number(Math.min(5, 3.4 + ((hash(centre) % 100) / 100) * 1.4).toFixed(2)),
    activeCentres: isAll ? 26 : 1,
    totalEmployees: Math.max(5, Math.round(471 * share)),
    peopleBenefited: Math.round(8035102 * share),
    passholders: {
      primary: Math.round(9712 * share),
      inactive: Math.round(5962 * share),
      disabled: Math.round(830 * share),
    },
    revenue: whole(2126718),
    expense: whole(114910),
    waterSavedL: dec(977162.4, 1),
    waterRecycledL: dec(1381742.5, 1),
    energySavedKw: dec(2851.47, 2),
    peopleServed: {
      total: laundry + toilets + showers + water,
      laundry,
      toilets,
      showers,
      drinkingWater: { count: water, liters: whole(2250) },
    },
  };
}

const respond = <T>(body: T) => of(new HttpResponse({ status: 200, body })).pipe(delay(500));

export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method !== 'GET') return next(req);

  if (req.url.startsWith('/api/centres/options')) {
    return respond(CENTRES);
  }

  if (req.url.startsWith('/api/dashboard/stats')) {
    const centre = req.params.get('centre') ?? 'all';
    const period = (req.params.get('period') ?? 'this-month') as Period;
    return respond(buildStats(centre, period));
  }

  return next(req); // every other request goes to the real backend as usual
};