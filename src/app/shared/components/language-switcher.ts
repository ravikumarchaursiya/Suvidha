import { Component, inject } from '@angular/core';
import { LocaleService } from '../../core/config/locale';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  template: `<select
    aria-label="Language / भाषा"
    #control
    [value]="locale.language()"
    (change)="locale.set(control.value)"
  >
    <option value="en">EN</option>
    <option value="hi">हिन्दी</option>
    <option value="mr">मराठी</option>
  </select>`,
  styles: `
    select {
      border: 1px solid var(--portal-line);
      border-radius: 8px;
      background: white;
      color: var(--portal-ink);
      padding: 8px;
      font: inherit;
      font-size: 14px;
    }
    select:focus-visible {
      outline: 2px solid var(--portal-brand);
    }
  `,
})
export class LanguageSwitcherComponent {
  readonly locale = inject(LocaleService);
}
