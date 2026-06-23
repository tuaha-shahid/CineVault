import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MediaStoreService } from '../../core/services/media-store.service';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ThemeToggleComponent],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent {
  private readonly store = inject(MediaStoreService);
  private readonly router = inject(Router);
  
  readonly isMobileMenuOpen = signal(false);
  readonly isSearchExpanded = signal(false);
  
  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update(v => !v);
  }

  toggleSearch(): void {
    this.isSearchExpanded.update(v => !v);
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input && input.value.length >= 3) {
      this.store.search(input.value);
      if (!this.router.url.includes('/search')) {
        this.router.navigate(['/search']);
      }
    }
  }
}
