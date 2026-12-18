import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthService } from '../../core/auth/auth.service';
import { UserStore } from '../users/store';
import { CentresI18nService, CentresTranslatePipe } from './centres-i18n';
import { Centre, CentreStatus, CentreStore } from './store';

type SortField = 'id' | 'name' | 'region' | 'manager' | 'occupancy' | 'status';
type OccupancyBand = 'ALL' | 'OPTIMAL' | 'HIGH' | 'CRITICAL';

@Component({
  selector: 'app-centres',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatPaginatorModule,
    MatTooltipModule,
    CentresTranslatePipe,
  ],
  templateUrl: './centres.component.html',
  styleUrl: './centres.component.scss',
})
export class CentresComponent implements OnInit {
  readonly store = inject(CentreStore);
  readonly directory = inject(UserStore);
  readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly i18n = inject(CentresI18nService);

  // Filters & View State
  readonly filtersExpanded = signal<boolean>(true);
  readonly viewMode = signal<'table' | 'grid'>('table');
  readonly searchQuery = signal<string>('');
  readonly regionFilter = signal<string>('ALL');
  readonly statusFilter = signal<string>('ALL');
  readonly occupancyFilter = signal<OccupancyBand>('ALL');

  // Sort & Pagination
  readonly sortField = signal<SortField>('id');
  readonly sortDir = signal<'asc' | 'desc'>('asc');
  readonly pageIndex = signal<number>(0);
  readonly pageSize = signal<number>(5);

  // Selection, Drawer, Modal, Toast
  readonly selectedIds = signal<Set<string>>(new Set());
  readonly drawerCentre = signal<Centre | null>(null);
  readonly modalOpen = signal<boolean>(false);
  readonly editingCentre = signal<Centre | null>(null);
  readonly capacityConfirmNeeded = signal<boolean>(false);
  readonly capacityConfirmed = signal<boolean>(false);

  readonly assignModalCentre = signal<Centre | null>(null);
  readonly assignManagerInput = signal<string>('');
  readonly toastMsg = signal<string | null>(null);

  readonly regions = ['North', 'South', 'East', 'West'];
  readonly statuses: CentreStatus[] = ['Active', 'Maintenance', 'Inactive', 'Planned'];

  readonly centreForm = this.fb.nonNullable.group({
    id: ['', [Validators.required, Validators.minLength(3)]],
    name: ['', [Validators.required, Validators.minLength(2)]],
    region: ['West', [Validators.required]],
    cityState: ['', [Validators.required]],
    manager: ['', [Validators.required]],
    capacity: [120, [Validators.required, Validators.min(1)]],
    status: ['Active' as CentreStatus, [Validators.required]],
    remarks: [''],
  });

  // KPI Metrics
  readonly kpis = computed(() => {
    const list = this.store.centres();
    const totalCentres = list.length;
    let activeCount = 0;
    let offlineCount = 0;
    let totalCapacity = 0;
    let totalEnrolled = 0;

    for (const c of list) {
      totalCapacity += c.capacity;
      totalEnrolled += c.enrolled;
      if (c.status === 'Active') {
        activeCount += 1;
      } else if (c.status === 'Maintenance' || c.status === 'Inactive') {
        offlineCount += 1;
      }
    }

    let overallOccupancy = 0;
    if (totalCapacity > 0) {
      overallOccupancy = Math.round((totalEnrolled / totalCapacity) * 100);
    }

    return {
      totalCentres,
      activeCount,
      offlineCount,
      totalCapacity,
      overallOccupancy,
    };
  });

  readonly activeFilterChips = computed(() => {
    const chips: { key: string; label: string }[] = [];
    if (this.searchQuery().trim().length > 0) {
      chips.push({ key: 'search', label: `${this.i18n.translate('Search')}: "${this.searchQuery().trim()}"` });
    }
    if (this.regionFilter() !== 'ALL') {
      chips.push({ key: 'region', label: `${this.i18n.translate('Region')}: ${this.i18n.translate(this.regionFilter())}` });
    }
    if (this.statusFilter() !== 'ALL') {
      chips.push({ key: 'status', label: `${this.i18n.translate('Status')}: ${this.i18n.translate(this.statusFilter())}` });
    }
    if (this.occupancyFilter() !== 'ALL') {
      let bandLabel = 'Optimal (<80%)';
      if (this.occupancyFilter() === 'HIGH') {
        bandLabel = 'High (80–95%)';
      } else if (this.occupancyFilter() === 'CRITICAL') {
        bandLabel = 'Critical (>95%)';
      }
      chips.push({ key: 'occupancy', label: this.i18n.translate(bandLabel) });
    }
    return chips;
  });

  readonly filteredCentres = computed<Centre[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const region = this.regionFilter();
    const status = this.statusFilter();
    const occBand = this.occupancyFilter();

    const filtered = this.store.centres().filter((c) => {
      if (query.length > 0) {
        const matchId = c.id.toLowerCase().includes(query);
        const matchName = c.name.toLowerCase().includes(query);
        const matchMgr = c.manager.toLowerCase().includes(query);
        if (!matchId && !matchName && !matchMgr) {
          return false;
        }
      }
      if (region !== 'ALL' && c.region !== region) {
        return false;
      }
      if (status !== 'ALL' && c.status !== status) {
        return false;
      }
      if (occBand !== 'ALL') {
        const pct = this.getOccupancyPercent(c);
        if (occBand === 'OPTIMAL' && pct >= 80) {
          return false;
        }
        if (occBand === 'HIGH' && (pct < 80 || pct > 95)) {
          return false;
        }
        if (occBand === 'CRITICAL' && pct <= 95) {
          return false;
        }
      }
      return true;
    });

    const field = this.sortField();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    return [...filtered].sort((a, b) => {
      if (field === 'occupancy') {
        return (this.getOccupancyPercent(a) - this.getOccupancyPercent(b)) * dir;
      }
      const valA = String(a[field] ?? '');
      const valB = String(b[field] ?? '');
      return valA.localeCompare(valB) * dir;
    });
  });

  readonly paginatedCentres = computed<Centre[]>(() => {
    const all = this.filteredCentres();
    const start = this.pageIndex() * this.pageSize();
    return all.slice(start, start + this.pageSize());
  });

  readonly allVisibleSelected = computed<boolean>(() => {
    const visible = this.paginatedCentres();
    if (visible.length === 0) {
      return false;
    }
    const sel = this.selectedIds();
    return visible.every((c) => sel.has(c.id));
  });

  readonly drawerStaffCount = computed<number>(() => {
    const c = this.drawerCentre();
    if (!c) {
      return 0;
    }
    return this.directory.users().filter((u) => u.centre === c.name).length;
  });

  ngOnInit(): void {
    this.store.refreshCentres().subscribe();
  }

  getOccupancyPercent(c: Centre): number {
    if (c.capacity <= 0) {
      return 0;
    }
    return Math.round((c.enrolled / c.capacity) * 100);
  }

  getThresholdClass(pct: number): string {
    if (pct > 95) {
      return 'occ-critical';
    }
    if (pct >= 80) {
      return 'occ-high';
    }
    return 'occ-optimal';
  }

  getStatusPillClass(status: CentreStatus): string {
    if (status === 'Active') {
      return 'pill-active';
    }
    if (status === 'Maintenance') {
      return 'pill-maintenance';
    }
    if (status === 'Inactive') {
      return 'pill-inactive';
    }
    return 'pill-planned';
  }

  getManagerInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  toggleSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(field);
      this.sortDir.set('asc');
    }
  }

  onFilterChange(): void {
    this.pageIndex.set(0);
  }

  clearChip(key: string): void {
    if (key === 'search') {
      this.searchQuery.set('');
    } else if (key === 'region') {
      this.regionFilter.set('ALL');
    } else if (key === 'status') {
      this.statusFilter.set('ALL');
    } else if (key === 'occupancy') {
      this.occupancyFilter.set('ALL');
    }
    this.pageIndex.set(0);
  }

  resetAllFilters(): void {
    this.searchQuery.set('');
    this.regionFilter.set('ALL');
    this.statusFilter.set('ALL');
    this.occupancyFilter.set('ALL');
    this.pageIndex.set(0);
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
  }

  toggleSelect(id: string, event: Event): void {
    event.stopPropagation();
    this.selectedIds.update((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  toggleSelectAll(): void {
    const visible = this.paginatedCentres();
    if (this.allVisibleSelected()) {
      this.selectedIds.set(new Set());
      return;
    }
    const next = new Set(this.selectedIds());
    for (const c of visible) {
      next.add(c.id);
    }
    this.selectedIds.set(next);
  }

  bulkSetStatus(status: CentreStatus): void {
    const ids = this.selectedIds();
    if (ids.size === 0) {
      return;
    }
    this.store.bulkUpdateStatus(ids, status);
    this.selectedIds.set(new Set());
    this.showToast(`${ids.size} centres updated to ${this.i18n.translate(status)}`);
  }

  exportSelectedOrAll(): void {
    const ids = this.selectedIds();
    const list =
      ids.size > 0
        ? this.filteredCentres().filter((c) => ids.has(c.id))
        : this.filteredCentres();
    this.store.exportToCsv(list);
    this.showToast(this.i18n.translate('Export CSV') + ' ✓');
  }

  copyId(id: string, event: Event): void {
    event.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(id).catch(() => {});
    }
    this.showToast(this.i18n.translate('ID copied to clipboard!'));
  }

  openDrawer(centre: Centre): void {
    this.drawerCentre.set(centre);
  }

  closeDrawer(): void {
    this.drawerCentre.set(null);
  }

  onToggleStatus(centre: Centre, event: Event): void {
    event.stopPropagation();
    const next = this.store.toggleCentreStatus(centre.id);
    const currentDrawer = this.drawerCentre();
    if (currentDrawer && currentDrawer.id === centre.id) {
      this.drawerCentre.set({ ...currentDrawer, status: next });
    }
    this.showToast(`${centre.id} → ${this.i18n.translate(next)}`);
  }

  openAddModal(): void {
    this.editingCentre.set(null);
    this.capacityConfirmNeeded.set(false);
    this.capacityConfirmed.set(false);
    this.centreForm.reset({
      id: this.store.getNextCentreId(),
      name: '',
      region: 'West',
      cityState: '',
      manager: '',
      capacity: 120,
      status: 'Active',
      remarks: '',
    });
    this.centreForm.controls.id.enable();
    this.modalOpen.set(true);
  }

  openEditModal(centre: Centre, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.editingCentre.set(centre);
    this.capacityConfirmNeeded.set(false);
    this.capacityConfirmed.set(false);
    this.centreForm.reset({
      id: centre.id,
      name: centre.name,
      region: centre.region,
      cityState: centre.cityState ?? '',
      manager: centre.manager,
      capacity: centre.capacity,
      status: centre.status,
      remarks: centre.remarks ?? '',
    });
    this.centreForm.controls.id.disable();
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.editingCentre.set(null);
  }

  saveCentreForm(): void {
    if (this.centreForm.invalid) {
      this.centreForm.markAllAsTouched();
      return;
    }

    const raw = this.centreForm.getRawValue();
    const existing = this.editingCentre();

    if (existing && raw.capacity < existing.enrolled && !this.capacityConfirmed()) {
      this.capacityConfirmNeeded.set(true);
      return;
    }

    if (existing) {
      const updated: Centre = {
        ...existing,
        name: raw.name.trim(),
        region: raw.region,
        cityState: raw.cityState.trim(),
        manager: raw.manager.trim(),
        capacity: Number(raw.capacity),
        status: raw.status,
        remarks: raw.remarks.trim(),
      };
      this.store.updateCentre(updated);
      const currentDrawer = this.drawerCentre();
      if (currentDrawer && currentDrawer.id === updated.id) {
        this.drawerCentre.set(updated);
      }
      this.showToast(`${updated.name} updated`);
    } else {
      const created: Centre = {
        id: raw.id.trim().toUpperCase(),
        name: raw.name.trim(),
        region: raw.region,
        cityState: raw.cityState.trim(),
        manager: raw.manager.trim(),
        capacity: Number(raw.capacity),
        enrolled: 0,
        status: raw.status,
        remarks: raw.remarks.trim(),
        operatingHours: '06:00 – 22:00 (All Days)',
        recentAlerts: [],
      };
      this.store.addCentre(created);
      this.showToast(`${created.name} added`);
    }

    this.closeModal();
  }

  openAssignManager(centre: Centre, event: Event): void {
    event.stopPropagation();
    this.assignModalCentre.set(centre);
    this.assignManagerInput.set(centre.manager);
  }

  confirmAssignManager(): void {
    const c = this.assignModalCentre();
    const name = this.assignManagerInput().trim();
    if (!c || name.length < 2) {
      return;
    }
    this.store.assignManager(c.id, name);
    const currentDrawer = this.drawerCentre();
    if (currentDrawer && currentDrawer.id === c.id) {
      this.drawerCentre.set({ ...currentDrawer, manager: name });
    }
    this.assignModalCentre.set(null);
    this.showToast(`${c.id} → ${name}`);
  }

  retryLoad(): void {
    this.store.refreshCentres().subscribe();
  }

  private showToast(msg: string): void {
    this.toastMsg.set(msg);
    setTimeout(() => {
      if (this.toastMsg() === msg) {
        this.toastMsg.set(null);
      }
    }, 3000);
  }
}
