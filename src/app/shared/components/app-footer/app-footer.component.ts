import { Component } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-version';

@Component({
  selector: 'app-footer',
  standalone: true,
  templateUrl: './app-footer.component.html',
  styleUrl: './app-footer.component.scss',
})
export class AppFooterComponent {
  readonly config = APP_CONFIG;
}
