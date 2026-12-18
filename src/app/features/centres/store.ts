import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';

export type CentreStatus = 'Active' | 'Maintenance' | 'Inactive' | 'Planned';

export interface CentreAlert {
  id: string;
  date: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
}

export interface Centre {
  id: string;
  name: string;
  region: string;
  manager: string;
  capacity: number;
  enrolled: number;
  status: CentreStatus;
  cityState?: string;
  address?: string;
  coordinates?: string;
  operatingHours?: string;
  managerPhone?: string;
  managerEmail?: string;
  remarks?: string;
  recentAlerts?: CentreAlert[];
  updatedAt?: string;
}

const STORAGE_KEY = 'suvidha.centres';
const API_BASE = '/api/centres';

const DEFAULT_CENTRES: Centre[] = [
  {
    id: 'CTR-001',
    name: 'Mumbai Central Hub',
    region: 'West',
    manager: 'Rohan Deshmukh',
    capacity: 150,
    enrolled: 138,
    status: 'Active',
    cityState: 'Mumbai, Maharashtra',
    address: 'Plot 14, Dr. Anand Rao Nair Marg, Mumbai Central',
    coordinates: '18.9690° N, 72.8193° E',
    operatingHours: '06:00 – 22:00 (All Days)',
    managerPhone: '+91 98201 44510',
    managerEmail: 'rohan.d@suvidha.org',
    remarks: 'High footfall transit hub near central railway concourse.',
    recentAlerts: [
      {
        id: 'ALT-101',
        date: '2026-12-16',
        severity: 'warning',
        message: 'Peak occupancy exceeded 90% during evening shift.',
      },
      {
        id: 'ALT-102',
        date: '2026-12-12',
        severity: 'info',
        message: 'Water recycling filtration unit serviced.',
      },
    ],
  },
  {
    id: 'CTR-002',
    name: 'Pune East Kendra',
    region: 'West',
    manager: 'Sneha Kulkarni',
    capacity: 120,
    enrolled: 104,
    status: 'Active',
    cityState: 'Pune, Maharashtra',
    address: 'Survey 42, Viman Nagar Link Road, Pune',
    coordinates: '18.5679° N, 73.9143° E',
    operatingHours: '07:00 – 21:00 (All Days)',
    managerPhone: '+91 98230 77123',
    managerEmail: 'sneha.k@suvidha.org',
    remarks: 'Solar-assisted hot water and laundry bay operational.',
    recentAlerts: [
      {
        id: 'ALT-103',
        date: '2026-12-15',
        severity: 'info',
        message: 'Monthly hygiene & water quality audit passed (98%).',
      },
    ],
  },
  {
    id: 'CTR-003',
    name: 'Delhi NCR Dwarka',
    region: 'North',
    manager: 'Vikram Mehta',
    capacity: 180,
    enrolled: 174,
    status: 'Active',
    cityState: 'New Delhi, Delhi',
    address: 'Sector 10 Metro Plaza, Dwarka, New Delhi',
    coordinates: '28.5823° N, 77.0500° E',
    operatingHours: '05:30 – 23:00 (All Days)',
    managerPhone: '+91 98112 33098',
    managerEmail: 'vikram.m@suvidha.org',
    remarks: 'Flagship northern hub operating near maximum capacity.',
    recentAlerts: [
      {
        id: 'ALT-104',
        date: '2026-12-17',
        severity: 'critical',
        message: 'Occupancy at 97% — overflow queue management active.',
      },
    ],
  },
  {
    id: 'CTR-004',
    name: 'Chennai Adyar Centre',
    region: 'South',
    manager: 'Kavitha Nair',
    capacity: 100,
    enrolled: 64,
    status: 'Maintenance',
    cityState: 'Chennai, Tamil Nadu',
    address: '18 Sardar Patel Road, Adyar, Chennai',
    coordinates: '13.0012° N, 80.2565° E',
    operatingHours: '08:00 – 20:00 (Partial)',
    managerPhone: '+91 98401 66211',
    managerEmail: 'kavitha.n@suvidha.org',
    remarks: 'Bay 2 plumbing & RO pump upgrade underway.',
    recentAlerts: [
      {
        id: 'ALT-105',
        date: '2026-12-18',
        severity: 'warning',
        message: 'Scheduled maintenance on Greywater Tank #2 until Dec 20.',
      },
    ],
  },
  {
    id: 'CTR-005',
    name: 'Kolkata Salt Lake',
    region: 'East',
    manager: 'Arjun Sen',
    capacity: 140,
    enrolled: 0,
    status: 'Planned',
    cityState: 'Kolkata, West Bengal',
    address: 'Block EP, Sector V, Bidhannagar, Kolkata',
    coordinates: '22.5726° N, 88.4310° E',
    operatingHours: 'Pending Commissioning',
    managerPhone: '+91 98300 55412',
    managerEmail: 'arjun.s@suvidha.org',
    remarks: 'Commissioning & biometric terminal installation scheduled.',
    recentAlerts: [],
  },
  {
    id: 'CTR-006',
    name: 'Ahmedabad Sabarmati Hub',
    region: 'West',
    manager: 'Pranav Patel',
    capacity: 130,
    enrolled: 92,
    status: 'Active',
    cityState: 'Ahmedabad, Gujarat',
    address: 'Riverfront West Promenade, Sabarmati, Ahmedabad',
    coordinates: '23.0685° N, 72.5800° E',
    operatingHours: '06:00 – 22:00 (All Days)',
    managerPhone: '+91 98250 11890',
    managerEmail: 'pranav.p@suvidha.org',
    remarks: 'Steady daily utilization with zero downtime.',
    recentAlerts: [],
  },
  {
    id: 'CTR-007',
    name: 'Bengaluru Majestic Kendra',
    region: 'South',
    manager: 'Divya Rao',
    capacity: 160,
    enrolled: 134,
    status: 'Active',
    cityState: 'Bengaluru, Karnataka',
    address: 'Kempegowda Bus Terminus East Wing, Bengaluru',
    coordinates: '12.9767° N, 77.5713° E',
    operatingHours: '05:30 – 23:00 (All Days)',
    managerPhone: '+91 98450 99214',
    managerEmail: 'divya.r@suvidha.org',
    remarks: 'High morning commuter volume.',
    recentAlerts: [
      {
        id: 'ALT-106',
        date: '2026-12-14',
        severity: 'info',
        message: 'New solar inverter bank commissioned.',
      },
    ],
  },
  {
    id: 'CTR-008',
    name: 'Jaipur Sindhi Camp',
    region: 'North',
    manager: 'Mahesh Rathore',
    capacity: 95,
    enrolled: 18,
    status: 'Inactive',
    cityState: 'Jaipur, Rajasthan',
    address: 'Station Road, Sindhi Camp, Jaipur',
    coordinates: '26.9221° N, 75.7995° E',
    operatingHours: 'Temporarily Paused',
    managerPhone: '+91 98290 44321',
    managerEmail: 'mahesh.r@suvidha.org',
    remarks: 'Awaiting municipal water line reconnection.',
    recentAlerts: [
      {
        id: 'ALT-107',
        date: '2026-12-10',
        severity: 'critical',
        message: 'Centre marked inactive due to municipal supply shutdown.',
      },
    ],
  },
];

function escapeCsvCell(value: string): string {
  const needsQuotes =
    value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r');
  if (needsQuotes) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

@Injectable({ providedIn: 'root' })
export class CentreStore {
  private readonly http = inject(HttpClient);

  readonly useMockFallback = signal<boolean>(true);
  readonly isLoading = signal<boolean>(false);
  readonly loadError = signal<string | null>(null);
  readonly centres = signal<Centre[]>(this.loadInitialCentres());

  refreshCentres(): Observable<Centre[]> {
    this.isLoading.set(true);
    this.loadError.set(null);

    if (this.useMockFallback()) {
      setTimeout(() => {
        this.isLoading.set(false);
      }, 240);
      return of(this.centres());
    }

    return this.http.get<Centre[]>(API_BASE).pipe(
      tap((list) => {
        this.centres.set(list);
        this.persist(list);
        this.isLoading.set(false);
      }),
      catchError(() => {
        this.loadError.set('Unable to load centres from server. Showing cached data.');
        this.isLoading.set(false);
        return of(this.centres());
      }),
    );
  }

  addCentre(centre: Centre): void {
    const updated = [
      { ...centre, updatedAt: new Date().toISOString() },
      ...this.centres(),
    ];
    this.centres.set(updated);
    this.persist(updated);
  }

  updateCentre(updatedCentre: Centre): void {
    const updated = this.centres().map((item) => {
      if (item.id === updatedCentre.id) {
        return {
          ...item,
          ...updatedCentre,
          updatedAt: new Date().toISOString(),
        };
      }
      return item;
    });
    this.centres.set(updated);
    this.persist(updated);
  }

  toggleCentreStatus(centreId: string): CentreStatus {
    let nextStatus: CentreStatus = 'Active';
    const updated = this.centres().map((item) => {
      if (item.id !== centreId) {
        return item;
      }
      if (item.status === 'Active') {
        nextStatus = 'Maintenance';
      } else if (item.status === 'Maintenance') {
        nextStatus = 'Inactive';
      } else {
        nextStatus = 'Active';
      }
      return {
        ...item,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };
    });
    this.centres.set(updated);
    this.persist(updated);
    return nextStatus;
  }

  bulkUpdateStatus(ids: Set<string>, status: CentreStatus): void {
    const nowIso = new Date().toISOString();
    const updated = this.centres().map((item) => {
      if (ids.has(item.id)) {
        return { ...item, status, updatedAt: nowIso };
      }
      return item;
    });
    this.centres.set(updated);
    this.persist(updated);
  }

  assignManager(centreId: string, managerName: string): void {
    const updated = this.centres().map((item) => {
      if (item.id === centreId) {
        return {
          ...item,
          manager: managerName.trim(),
          updatedAt: new Date().toISOString(),
        };
      }
      return item;
    });
    this.centres.set(updated);
    this.persist(updated);
  }

  exportToCsv(list: Centre[]): void {
    const headers = [
      'Centre ID',
      'Centre Name',
      'Region',
      'City / State',
      'Manager',
      'Capacity',
      'Enrolled',
      'Occupancy %',
      'Status',
      'Operating Hours',
    ];
    const rows: string[] = [headers.map(escapeCsvCell).join(',')];

    for (const c of list) {
      const occ = c.capacity > 0 ? Math.round((c.enrolled / c.capacity) * 100) : 0;
      const line = [
        c.id,
        c.name,
        c.region,
        c.cityState ?? '-',
        c.manager,
        String(c.capacity),
        String(c.enrolled),
        `${occ}%`,
        c.status,
        c.operatingHours ?? '-',
      ];
      rows.push(line.map((cell) => escapeCsvCell(cell)).join(','));
    }

    const blob = new Blob([`\uFEFF${rows.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `suvidha-centres-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  getNextCentreId(): string {
    const maxNum = this.centres().reduce((max, item) => {
      const match = item.id.match(/\d+/);
      const num = match ? Number(match[0]) : 0;
      return num > max ? num : max;
    }, 0);
    return `CTR-${String(maxNum + 1).padStart(3, '0')}`;
  }

  private persist(list: Centre[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }

  private loadInitialCentres(): Centre[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Centre[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore parse errors
    }
    this.persist(DEFAULT_CENTRES);
    return DEFAULT_CENTRES;
  }
}
