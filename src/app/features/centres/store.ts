import { Injectable, signal } from '@angular/core';
export interface Centre {
  id: string;
  name: string;
  region: string;
  manager: string;
  capacity: number;
  enrolled: number;
  status: 'Active' | 'Maintenance' | 'Planned';
}

@Injectable({ providedIn: 'root' })
export class CentreStore {
  readonly centres = signal<Centre[]>(
    JSON.parse(localStorage.getItem('suvidha.centres') ?? 'null') ?? [
      {
        id: 'CTR-001',
        name: 'Mumbai Central Hub',
        region: 'West',
        manager: 'Rohan Deshmukh',
        capacity: 150,
        enrolled: 138,
        status: 'Active',
      },
      {
        id: 'CTR-002',
        name: 'Pune East Kendra',
        region: 'West',
        manager: 'Sneha Kulkarni',
        capacity: 120,
        enrolled: 104,
        status: 'Active',
      },
      {
        id: 'CTR-003',
        name: 'Delhi NCR Dwarka',
        region: 'North',
        manager: 'Vikram Mehta',
        capacity: 180,
        enrolled: 162,
        status: 'Active',
      },
      {
        id: 'CTR-004',
        name: 'Chennai Adyar Centre',
        region: 'South',
        manager: 'Kavitha Nair',
        capacity: 100,
        enrolled: 64,
        status: 'Maintenance',
      },
      {
        id: 'CTR-005',
        name: 'Kolkata Salt Lake',
        region: 'East',
        manager: 'Arjun Sen',
        capacity: 140,
        enrolled: 0,
        status: 'Planned',
      },
    ],
  );
}
