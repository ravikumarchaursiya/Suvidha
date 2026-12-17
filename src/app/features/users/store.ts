import { Injectable, signal } from '@angular/core';
import { ALL_ROLES } from '../../core/config/navigation.config';
export interface UserRecord {
  id: string;
  name: string;
  created?: string;
  email: string;
  role: string;
  centre: string;
  status: 'Active' | 'Inactive';
}

@Injectable({ providedIn: 'root' })
export class UserStore {
  availableRoles(): string[] {
    const profiles: { name: string }[] = JSON.parse(
      localStorage.getItem('suvidha.profiles') || '[]',
    );
    return [...new Set([...ALL_ROLES, ...profiles.map((profile) => profile.name)])];
  }
  readonly users = signal<UserRecord[]>(
    JSON.parse(localStorage.getItem('suvidha.users') ?? 'null') ?? [
      {
        id: 'USR-1042',
        name: 'Ananya Sharma',
        email: 'ananya.sharma@hul.com',
        role: 'Super Admin',
        centre: 'All Centres (HQ)',
        status: 'Active',
      },
      {
        id: 'USR-1043',
        name: 'Rohan Deshmukh',
        email: 'rohan.d@hul.com',
        role: 'Centre Manager',
        centre: 'Mumbai Central Hub',
        status: 'Active',
      },
      {
        id: 'USR-1044',
        name: 'Priya Nair',
        email: 'priya.nair@hul.com',
        role: 'Field Supervisor',
        centre: 'Pune East Kendra',
        status: 'Active',
      },
      {
        id: 'USR-1045',
        name: 'Amit Verma',
        email: 'amit.verma@hul.com',
        role: 'Viewer',
        centre: 'Delhi NCR Dwarka',
        status: 'Inactive',
      },
    ],
  );
}
