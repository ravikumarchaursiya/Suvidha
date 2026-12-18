import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { UserRecord, UserStore } from '../users/store';
import { RolesI18nService, RolesTranslatePipe } from './roles-i18n';
import { RoleProfile, RolesService } from './roles.service';

type StateFilter = 'ALL' | 'ENABLED' | 'DISABLED';
type CategoryFilter = 'ALL' | 'Core' | 'Management' | 'Reports';
type RoleModalMode = 'create' | 'duplicate' | 'edit';

export interface CompareDiffRow {
  module: string;
  action: string;
  inA: boolean;
  inB: boolean;
  status: 'SAME' | 'ONLY_A' | 'ONLY_B';
}

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatIconModule,
    MatTooltipModule,
    RolesTranslatePipe,
  ],
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent implements OnInit {
  readonly rolesService = inject(RolesService);
  readonly usersStore = inject(UserStore);
  private readonly fb = inject(FormBuilder);
  private readonly i18n = inject(RolesI18nService);

  readonly actions = ['View', 'Create', 'Edit', 'Override', 'Export'];
  readonly colorOptions = ['#005baa', '#0f8b8d', '#d97706', '#7c3aed', '#e11d48', '#059669'];

  // Left sidebar & selection
  readonly roleSearch = signal<string>('');
  readonly selectedRoleName = signal<string>('Super Admin');
  readonly draftGrants = signal<Set<string>>(new Set());

  // Matrix Filters
  readonly filtersExpanded = signal<boolean>(false);
  readonly moduleQuery = signal<string>('');
  readonly stateFilter = signal<StateFilter>('ALL');
  readonly categoryFilter = signal<CategoryFilter>('ALL');
  readonly changesOnly = signal<boolean>(false);

  // Modals & Drawers
  readonly compareModalOpen = signal<boolean>(false);
  readonly compareRoleA = signal<string>('Super Admin');
  readonly compareRoleB = signal<string>('Centre Manager');
  readonly compareDiffOnly = signal<boolean>(false);

  readonly staffDrawerOpen = signal<boolean>(false);
  readonly staffQuery = signal<string>('');
  readonly reassignTargets = signal<Record<string, string>>({});

  readonly roleModalOpen = signal<boolean>(false);
  readonly roleModalMode = signal<RoleModalMode>('create');
  readonly roleModalError = signal<string>('');
  readonly toastMsg = signal<string | null>(null);

  readonly roleForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: ['', [Validators.required, Validators.minLength(2)]],
    color: ['#005baa', [Validators.required]],
    cloneFrom: [''],
  });

  readonly filteredProfiles = computed<RoleProfile[]>(() => {
    const q = this.roleSearch().trim().toLowerCase();
    const list = this.rolesService.profiles();
    if (q.length === 0) {
      return list;
    }
    return list.filter((p) => {
      const matchName = p.name.toLowerCase().includes(q);
      const matchDesc = p.description.toLowerCase().includes(q);
      return matchName || matchDesc;
    });
  });

  readonly currentProfile = computed<RoleProfile>(() => {
    const name = this.selectedRoleName();
    const list = this.rolesService.profiles();
    const found = list.find((p) => p.name === name);
    if (found) {
      return found;
    }
    return list[0];
  });

  readonly isLocked = computed<boolean>(() => {
    return this.currentProfile().name === 'Super Admin';
  });

  readonly changedKeys = computed<string[]>(() => {
    const currentGrants = new Set(this.currentProfile().grants);
    const draft = this.draftGrants();
    const allKeys = new Set([...currentGrants, ...draft]);
    const diff: string[] = [];
    for (const key of allKeys) {
      if (draft.has(key) !== currentGrants.has(key)) {
        diff.push(key);
      }
    }
    return diff;
  });

  readonly isDirty = computed<boolean>(() => {
    return this.changedKeys().length > 0;
  });

  readonly canDeleteCurrent = computed<boolean>(() => {
    const p = this.currentProfile();
    if (p.system) {
      return false;
    }
    return this.getUserCount(p.name) === 0;
  });

  readonly visibleModules = computed<string[]>(() => {
    const q = this.moduleQuery().trim().toLowerCase();
    const stFilter = this.stateFilter();
    const catFilter = this.categoryFilter();
    const onlyChanged = this.changesOnly();
    const draft = this.draftGrants();

    return this.rolesService.allModules.filter((mod) => {
      if (catFilter !== 'ALL' && this.rolesService.getModuleCategory(mod) !== catFilter) {
        return false;
      }
      if (q.length > 0) {
        const translated = this.i18n.translate(mod).toLowerCase();
        if (!mod.toLowerCase().includes(q) && !translated.includes(q)) {
          return false;
        }
      }
      const allowed = this.rolesService.allowedActions(mod);
      if (stFilter === 'ENABLED') {
        const hasEnabled = allowed.some((a) => draft.has(`${mod}/${a}`));
        if (!hasEnabled) {
          return false;
        }
      } else if (stFilter === 'DISABLED') {
        const hasDisabled = allowed.some((a) => !draft.has(`${mod}/${a}`));
        if (!hasDisabled) {
          return false;
        }
      }
      if (onlyChanged) {
        const hasChange = allowed.some((a) => this.isKeyChanged(`${mod}/${a}`));
        if (!hasChange) {
          return false;
        }
      }
      return true;
    });
  });

  readonly compareRows = computed<CompareDiffRow[]>(() => {
    const roleA = this.rolesService.profiles().find((p) => p.name === this.compareRoleA());
    const roleB = this.rolesService.profiles().find((p) => p.name === this.compareRoleB());
    if (!roleA || !roleB) {
      return [];
    }
    const setA = new Set(roleA.grants);
    const setB = new Set(roleB.grants);
    const diffOnly = this.compareDiffOnly();
    const rows: CompareDiffRow[] = [];

    for (const mod of this.rolesService.allModules) {
      for (const action of this.rolesService.allowedActions(mod)) {
        const key = `${mod}/${action}`;
        const inA = setA.has(key);
        const inB = setB.has(key);
        let status: CompareDiffRow['status'] = 'SAME';
        if (inA && !inB) {
          status = 'ONLY_A';
        } else if (!inA && inB) {
          status = 'ONLY_B';
        }
        if (diffOnly && status === 'SAME') {
          continue;
        }
        rows.push({ module: mod, action, inA, inB, status });
      }
    }
    return rows;
  });

  readonly assignedStaff = computed<UserRecord[]>(() => {
    const roleName = this.currentProfile().name;
    const q = this.staffQuery().trim().toLowerCase();
    return this.usersStore.users().filter((u) => {
      if (u.role !== roleName) {
        return false;
      }
      if (q.length === 0) {
        return true;
      }
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.centre.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.rolesService.loadProfiles().subscribe(() => {
      const curr = this.currentProfile();
      if (curr) {
        this.selectedRoleName.set(curr.name);
        this.draftGrants.set(new Set(curr.grants ?? []));
      }
    });
  }

  getUserCount(roleName: string): number {
    return this.usersStore.users().filter((u) => u.role === roleName).length;
  }

  formatUserCount(roleName: string): string {
    const count = this.getUserCount(roleName);
    if (count === 1) {
      return this.i18n.translate('1 user');
    }
    if (count === 0) {
      return this.i18n.translate('0 users');
    }
    return this.i18n.translate('{count} users', { count });
  }

  selectProfile(profile: RoleProfile): void {
    if (this.isDirty()) {
      return;
    }
    this.selectedRoleName.set(profile.name);
    this.draftGrants.set(new Set(profile.grants));
    this.resetMatrixFilters();
  }

  isKeyChanged(key: string): boolean {
    const currentSet = new Set(this.currentProfile().grants);
    return this.draftGrants().has(key) !== currentSet.has(key);
  }

  isRowComplete(moduleName: string): boolean {
    const allowed = this.rolesService.allowedActions(moduleName);
    const draft = this.draftGrants();
    return allowed.every((a) => draft.has(`${moduleName}/${a}`));
  }

  togglePermission(key: string): void {
    if (this.isLocked()) {
      return;
    }
    this.draftGrants.update((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  toggleRow(moduleName: string): void {
    if (this.isLocked()) {
      return;
    }
    const keys = this.rolesService.allowedActions(moduleName).map((a) => `${moduleName}/${a}`);
    const removeAll = keys.every((k) => this.draftGrants().has(k));
    this.draftGrants.update((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (removeAll) {
          next.delete(k);
        } else {
          next.add(k);
        }
      }
      return next;
    });
  }

  toggleColumn(action: string): void {
    if (this.isLocked()) {
      return;
    }
    const keys = this.visibleModules()
      .filter((m) => this.rolesService.allowedActions(m).includes(action))
      .map((m) => `${m}/${action}`);
    if (keys.length === 0) {
      return;
    }
    const removeAll = keys.every((k) => this.draftGrants().has(k));
    this.draftGrants.update((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (removeAll) {
          next.delete(k);
        } else {
          next.add(k);
        }
      }
      return next;
    });
  }

  applyTemplate(template: string): void {
    if (this.isLocked() || !template) {
      return;
    }
    const next = new Set<string>();
    for (const mod of this.rolesService.allModules) {
      for (const action of this.rolesService.allowedActions(mod)) {
        if (template === 'Full access') {
          next.add(`${mod}/${action}`);
        } else if (template === 'Read and export' && (action === 'View' || action === 'Export')) {
          next.add(`${mod}/${action}`);
        } else if (template === 'Read only' && action === 'View') {
          next.add(`${mod}/${action}`);
        }
      }
    }
    this.draftGrants.set(next);
  }

  saveChanges(): void {
    if (this.isLocked() || !this.isDirty()) {
      return;
    }
    const targetName = this.currentProfile().name;
    const grantsArr = Array.from(this.draftGrants());
    const updated = this.rolesService
      .profiles()
      .map((p) => (p.name === targetName ? { ...p, grants: grantsArr } : p));
    this.rolesService.saveProfiles(updated);
    this.showToast(this.i18n.translate('Permissions saved!'));
  }

  discardChanges(): void {
    this.draftGrants.set(new Set(this.currentProfile().grants));
    this.changesOnly.set(false);
    this.showToast(this.i18n.translate('Changes discarded.'));
  }

  resetMatrixFilters(): void {
    this.moduleQuery.set('');
    this.stateFilter.set('ALL');
    this.categoryFilter.set('ALL');
    this.changesOnly.set(false);
  }

  getActionTooltip(action: string): string {
    if (action === 'Override') {
      return this.i18n.translate(
        'Allows bypassing standard attendance locks and modifying team records',
      );
    }
    if (action === 'Export') {
      return this.i18n.translate('Allows downloading CSV/PDF operational and audit reports');
    }
    return this.i18n.translate('Select all {action}', { action });
  }

  // Compare Roles
  openCompareModal(): void {
    const list = this.rolesService.profiles();
    this.compareRoleA.set(this.currentProfile().name);
    const other = list.find((p) => p.name !== this.currentProfile().name) ?? list[0];
    this.compareRoleB.set(other.name);
    this.compareDiffOnly.set(false);
    this.compareModalOpen.set(true);
  }

  // Assigned Staff Drawer
  openStaffDrawer(): void {
    this.staffQuery.set('');
    this.staffDrawerOpen.set(true);
  }

  getReassignTarget(userId: string): string {
    const map = this.reassignTargets();
    if (map[userId]) {
      return map[userId];
    }
    const fallback = this.rolesService
      .profiles()
      .find((p) => p.name !== this.currentProfile().name);
    return fallback ? fallback.name : 'Viewer';
  }

  setReassignTarget(userId: string, roleName: string): void {
    this.reassignTargets.update((m) => ({ ...m, [userId]: roleName }));
  }

  reassignUser(user: UserRecord): void {
    const targetRole = this.getReassignTarget(user.id);
    if (targetRole === user.role) {
      return;
    }
    this.updateUserRoleInStore(user.id, targetRole);
    this.showToast(this.i18n.translate('Staff member reassigned!'));
  }

  removeUserFromRole(user: UserRecord): void {
    const fallbackRole = this.currentProfile().name === 'Viewer' ? 'Field Supervisor' : 'Viewer';
    this.updateUserRoleInStore(user.id, fallbackRole);
    this.showToast(this.i18n.translate('Staff member reassigned!'));
  }

  private updateUserRoleInStore(userId: string, newRole: string): void {
    this.usersStore.users.update((list) =>
      list.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
    );
    try {
      localStorage.setItem('suvidha.users', JSON.stringify(this.usersStore.users()));
    } catch {
      // ignore storage errors
    }
  }

  // Create / Duplicate / Edit / Delete Role Modal
  openRoleModal(mode: RoleModalMode): void {
    this.roleModalMode.set(mode);
    this.roleModalError.set('');
    const curr = this.currentProfile();

    if (mode === 'create') {
      this.roleForm.reset({
        name: '',
        description: '',
        color: '#005baa',
        cloneFrom: '',
      });
    } else if (mode === 'duplicate') {
      this.roleForm.reset({
        name: `${curr.name} Copy`,
        description: curr.description,
        color: curr.color,
        cloneFrom: curr.name,
      });
    } else {
      this.roleForm.reset({
        name: curr.name,
        description: curr.description,
        color: curr.color,
        cloneFrom: '',
      });
    }
    this.roleModalOpen.set(true);
  }

  saveRoleModal(): void {
    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }
    const raw = this.roleForm.getRawValue();
    const cleanName = raw.name.trim();
    const cleanDesc = raw.description.trim();
    const mode = this.roleModalMode();
    const list = this.rolesService.profiles();
    const curr = this.currentProfile();

    const duplicateExists = list.some(
      (p) =>
        p.name.toLowerCase() === cleanName.toLowerCase() &&
        (mode !== 'edit' || p.name !== curr.name),
    );
    if (duplicateExists) {
      this.roleModalError.set(this.i18n.translate('A role with this name already exists.'));
      return;
    }

    if (mode === 'edit') {
      const updated = list.map((p) =>
        p.name === curr.name
          ? { ...p, name: cleanName, description: cleanDesc, color: raw.color }
          : p,
      );
      this.rolesService.saveProfiles(updated);
      if (cleanName !== curr.name) {
        this.usersStore.users.update((users) =>
          users.map((u) => (u.role === curr.name ? { ...u, role: cleanName } : u)),
        );
        try {
          localStorage.setItem('suvidha.users', JSON.stringify(this.usersStore.users()));
        } catch {}
      }
      this.selectedRoleName.set(cleanName);
      this.showToast(this.i18n.translate('Role updated!'));
    } else {
      let grants: string[] = [];
      if (mode === 'duplicate') {
        grants = Array.from(this.draftGrants());
      } else if (raw.cloneFrom) {
        const source = list.find((p) => p.name === raw.cloneFrom);
        if (source) {
          grants = [...source.grants];
        }
      }
      const created: RoleProfile = {
        name: cleanName,
        description: cleanDesc,
        grants,
        system: false,
        color: raw.color,
      };
      this.rolesService.saveProfiles([...list, created]);
      this.selectedRoleName.set(created.name);
      this.draftGrants.set(new Set(created.grants));
      this.showToast(
        this.i18n.translate(mode === 'duplicate' ? 'Role duplicated!' : 'Role created!'),
      );
    }

    this.roleModalOpen.set(false);
  }

  deleteCurrentRole(): void {
    if (!this.canDeleteCurrent()) {
      return;
    }
    const targetName = this.currentProfile().name;
    const remaining = this.rolesService.profiles().filter((p) => p.name !== targetName);
    this.rolesService.saveProfiles(remaining);
    this.selectedRoleName.set(remaining[0].name);
    this.draftGrants.set(new Set(remaining[0].grants));
    this.showToast(this.i18n.translate('Role deleted.'));
  }

  private showToast(msg: string): void {
    this.toastMsg.set(msg);
    setTimeout(() => {
      if (this.toastMsg() === msg) {
        this.toastMsg.set(null);
      }
    }, 3200);
  }
}
