import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { ALL_ROLES, NAV_ITEMS } from '../../core/config/navigation.config';

export interface RoleProfile {
  name: string;
  description: string;
  grants: string[];
  system: boolean;
  color: string;
}

const STORAGE_KEY = 'suvidha.profiles';
const API_BASE = '/api/roles';

const DEFAULT_COLORS: Record<string, string> = {
  'Super Admin': '#005baa',
  'Centre Manager': '#0f8b8d',
  'Field Supervisor': '#d97706',
  Viewer: '#64748b',
};

const SUPPORTED_ACTIONS: Record<string, string[]> = {
  Dashboard: ['View'],
  'Manage Users': ['View', 'Create', 'Edit'],
  'Manage Roles': ['View', 'Create', 'Edit'],
  Attendance: ['View', 'Create', 'Edit', 'Override', 'Export'],
  'Manage Centres': ['View', 'Create', 'Edit'],
};

@Injectable({ providedIn: 'root' })
export class RolesService {
  private readonly http = inject(HttpClient);

  readonly useMockFallback = signal<boolean>(true);
  readonly isLoading = signal<boolean>(false);
  readonly allModules = NAV_ITEMS.map((item) => item.label);
  readonly profiles = signal<RoleProfile[]>(this.loadInitialProfiles());

  allowedActions(moduleName: string): string[] {
    return SUPPORTED_ACTIONS[moduleName] ?? ['View', 'Export'];
  }

  getModuleCategory(moduleName: string): 'Core' | 'Management' | 'Reports' {
    if (moduleName === 'Dashboard' || moduleName === 'Attendance') {
      return 'Core';
    }
    if (
      moduleName === 'Manage Users' ||
      moduleName === 'Manage Centres' ||
      moduleName === 'Manage Roles'
    ) {
      return 'Management';
    }
    return 'Reports';
  }

  loadProfiles(): Observable<RoleProfile[]> {
    if (this.useMockFallback()) {
      this.isLoading.set(false);
      return of(this.profiles());
    }

    this.isLoading.set(true);

    return this.http.get<RoleProfile[]>(API_BASE).pipe(
      tap((list) => {
        this.profiles.set(list);
        this.persist(list);
        this.isLoading.set(false);
      }),
      catchError(() => {
        this.isLoading.set(false);
        return of(this.profiles());
      }),
    );
  }

  saveProfiles(next: RoleProfile[]): void {
    this.profiles.set(next);
    this.persist(next);
  }

  private persist(list: RoleProfile[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }

  private loadInitialProfiles(): RoleProfile[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RoleProfile[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p) => ({
            ...p,
            description: p.description || p.name,
            grants: Array.isArray(p.grants) ? p.grants : [],
            color: p.color || DEFAULT_COLORS[p.name] || '#6366f1',
          }));
        }
      }
    } catch {
      // fall back to seeded profiles
    }

    const seeded: RoleProfile[] = ALL_ROLES.map((name) => {
      let description = 'Read only';
      if (name === 'Super Admin') {
        description = 'Full access';
      } else if (name === 'Centre Manager') {
        description = 'Centre operations';
      } else if (name === 'Field Supervisor') {
        description = 'Daily operations';
      }

      const grants = this.allModules.flatMap((module) => {
        const allowed = this.allowedActions(module);
        if (name === 'Super Admin') {
          return allowed.map((a) => `${module}/${a}`);
        }
        const navItem = NAV_ITEMS.find((i) => i.label === module);
        if (navItem && !navItem.roles.includes(name)) {
          return [];
        }
        if (!navItem && name !== 'Centre Manager') {
          return [];
        }
        return allowed
          .filter(
            (a) => a === 'View' || a === 'Export' || (module === 'Attendance' && a === 'Create'),
          )
          .map((a) => `${module}/${a}`);
      });

      return {
        name,
        description,
        grants,
        system: true,
        color: DEFAULT_COLORS[name] ?? '#6366f1',
      };
    });

    this.persist(seeded);
    return seeded;
  }
}
