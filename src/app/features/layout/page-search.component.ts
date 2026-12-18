import {
  ChangeDetectorRef,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { LocaleService, TranslatePipe } from '../../core/config/locale';
import { NavItem } from '../../core/config/navigation.config';

@Component({
  selector: 'app-page-search',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  templateUrl: './page-search.component.html',
  styleUrl: './page-search.component.scss',
})
export class PageSearchComponent {
  readonly items = input.required<NavItem[]>();
  private readonly locale = inject(LocaleService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('finder');
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly query = signal('');
  readonly results = computed(() => {
    const destinations = this.items().map(({ label, route }) => ({ label, route }));
    if (destinations.some((item) => item.route === '/users'))
      destinations.push({ label: 'Add User', route: '/users/add' });
    if (destinations.some((item) => item.route === '/centres'))
      destinations.push({ label: 'Add Centre', route: '/centres/add' });
    const term = this.query().trim().toLowerCase();
    return destinations.filter((item) =>
      [item.label, item.route, this.locale.translate(item.label)].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  });

  open() {
    const dialog = this.dialog().nativeElement;
    if (
      document.querySelector(
        'dialog[open], .cdk-overlay-pane [role="listbox"], .cdk-overlay-pane [role="menu"]',
      )
    )
      return;
    this.query.set('');
    dialog.showModal();
    dialog.querySelector('input')?.focus();
  }

  @HostListener('document:keydown', ['$event'])
  shortcut(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.isComposing) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.open();
    }
  }

  move(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.dialog().nativeElement.close();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    this.changeDetector.detectChanges();
    const links = Array.from(this.dialog().nativeElement.querySelectorAll('a'));
    if (!links.length) return;
    event.preventDefault();
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (event.key === 'ArrowDown') links[(index + 1) % links.length].focus();
    else if (index <= 0) links[links.length - 1].focus();
    else links[index - 1].focus();
  }
}
