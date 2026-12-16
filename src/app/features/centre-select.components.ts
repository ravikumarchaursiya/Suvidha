import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { CentreOption } from '../../../src/app/service/DashboardService';

let nextId = 0;

/**
 * Searchable single-select. Keyboard: Enter/Space/ArrowDown open, type to filter,
 * ArrowUp/Down + Home/End move, Enter picks, Escape closes.
 */
@Component({
  selector: 'app-centre-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="trigger"
      aria-haspopup="listbox"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="open() ? listId : null"
      (click)="toggle()"
      (keydown.arrowdown)="openFromKey($event)"
    >
      <svg class="pin" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        <circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.8" />
      </svg>
      <span class="text">
        <span class="kicker">Centre</span>
        <span class="name">{{ selectedName() }}</span>
      </span>
      <svg class="chev" [class.up]="open()" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    @if (open()) {
      <div class="panel">
        <input
          #search
          class="search"
          type="search"
          role="combobox"
          autocomplete="off"
          placeholder="Search centres"
          aria-label="Search centres"
          aria-expanded="true"
          [attr.aria-controls]="listId"
          [attr.aria-activedescendant]="filtered().length ? optionId(active()) : null"
          [value]="query()"
          (input)="onQuery($any($event.target).value)"
          (keydown)="onKey($event)"
        />
        <ul class="list" role="listbox" [id]="listId" aria-label="Centres">
          @for (o of filtered(); track o.id; let i = $index) {
            <li
              role="option"
              [id]="optionId(i)"
              [attr.aria-selected]="o.id === value()"
              [class.active]="i === active()"
              [class.selected]="o.id === value()"
              (mouseenter)="active.set(i)"
              (mousedown)="$event.preventDefault()"
              (click)="select(o)"
            >
              <span>{{ o.name }}</span>
              @if (o.id === value()) {
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              }
            </li>
          } @empty {
            <li class="empty" role="presentation">No centre matches “{{ query() }}”</li>
          }
        </ul>
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    .trigger {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-width: 210px;
      height: 48px;
      padding: 0 12px;
      border: 0;
      border-radius: 12px;
      background: transparent;
      color: var(--ink, #14202e);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .trigger:hover {
      background: var(--brand-tint, #e6f0fb);
    }
    .pin {
      flex: none;
      color: var(--brand, #005eb8);
    }
    .text {
      display: grid;
      flex: 1;
      min-width: 0;
      line-height: 1.2;
    }
    .kicker {
      font-size: 0.7rem;
      font-weight: 600;
      color: var(--ink-soft, #52627a);
    }
    .name {
      overflow: hidden;
      font-weight: 600;
      font-size: 0.92rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .chev {
      flex: none;
      color: var(--ink-soft, #52627a);
      transition: transform 0.18s ease;
    }
    .chev.up {
      transform: rotate(180deg);
    }
    .panel {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      z-index: 20;
      width: max(100%, 280px);
      padding: 8px;
      border: 1px solid var(--line, #dde5ef);
      border-radius: 14px;
      background: var(--surface, #fff);
      box-shadow: 0 18px 40px rgb(5 25 60 / 0.22);
    }
    .search {
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border: 1px solid var(--line, #dde5ef);
      border-radius: 10px;
      background: var(--bg, #f4f7fb);
      color: inherit;
      font: inherit;
      font-size: 0.9rem;
    }
    .list {
      max-height: 260px;
      margin: 8px 0 0;
      padding: 0;
      overflow-y: auto;
      list-style: none;
    }
    li[role='option'] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 9px 10px;
      border-radius: 8px;
      font-size: 0.9rem;
      cursor: pointer;
    }
    li.active {
      background: var(--brand-tint, #e6f0fb);
    }
    li.selected {
      color: var(--brand, #005eb8);
      font-weight: 600;
    }
    .empty {
      padding: 14px 10px;
      font-size: 0.85rem;
      color: var(--ink-soft, #52627a);
    }
    .search:focus-visible,
    .trigger:focus-visible {
      outline: 2px solid var(--brand, #005eb8);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .chev {
        transition: none;
      }
    }
  `,
})
export class CentreSelectComponent {
  readonly options = input.required<CentreOption[]>();
  readonly value = model.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly searchEl = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly uid = nextId++;

  readonly listId = `centre-list-${this.uid}`;
  readonly open = signal(false);
  readonly query = signal('');
  readonly active = signal(0);

  readonly selectedName = computed(
    () => this.options().find((o) => o.id === this.value())?.name ?? 'All Center',
  );

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.options().filter((o) => o.name.toLowerCase().includes(q)) : this.options();
  });

  optionId(i: number): string {
    return `${this.listId}-opt-${i}`;
  }

  toggle(): void {
    this.open() ? this.close(false) : this.openPanel();
  }

  openFromKey(e: Event): void {
    e.preventDefault();
    if (!this.open()) this.openPanel();
  }

  private openPanel(): void {
    this.query.set('');
    this.active.set(Math.max(0, this.options().findIndex((o) => o.id === this.value())));
    this.open.set(true);
    // Wait for the panel to render, then focus the search box and show the selected row.
    setTimeout(() => {
      this.searchEl()?.nativeElement.focus();
      this.scrollActive();
    });
  }

  private close(returnFocus: boolean): void {
    this.open.set(false);
    if (returnFocus) this.host.nativeElement.querySelector<HTMLElement>('.trigger')?.focus();
  }

  onQuery(q: string): void {
    this.query.set(q);
    this.active.set(0);
  }

  select(o: CentreOption): void {
    this.value.set(o.id);
    this.close(true);
  }

  onKey(e: KeyboardEvent): void {
    const n = this.filtered().length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (n) this.active.set((this.active() + 1) % n);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (n) this.active.set((this.active() - 1 + n) % n);
        break;
      case 'Home':
        e.preventDefault();
        this.active.set(0);
        break;
      case 'End':
        e.preventDefault();
        this.active.set(Math.max(0, n - 1));
        break;
      case 'Enter': {
        e.preventDefault();
        const o = this.filtered()[this.active()];
        if (o) this.select(o);
        break;
      }
      case 'Escape':
        e.preventDefault();
        this.close(true);
        return;
      case 'Tab':
        this.close(false);
        return;
    }
    this.scrollActive();
  }

  private scrollActive(): void {
    setTimeout(() =>
      this.host.nativeElement
        .querySelector(`#${this.optionId(this.active())}`)
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.close(false);
  }
}