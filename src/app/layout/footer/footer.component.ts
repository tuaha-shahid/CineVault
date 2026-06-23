import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="cv-footer">
      <div class="cv-footer-container">
        
        <!-- Brand Column -->
        <div class="cv-footer-col cv-footer-col--brand">
          <a routerLink="/" class="cv-logo">
            Cine<span>Vault</span>
          </a>
          <p class="cv-tagline">
            Premium streaming, ad-free forever.<br>
            Built for the modern web.
          </p>
          <div class="cv-trust-line"> No ads • No tracking • Just cinema </div>
        </div>

        <!-- Links Columns -->
        <div class="cv-footer-col">
          <h4>Browse</h4>
          <nav>
            <a routerLink="/movie">Movies</a>
            <a routerLink="/tv">TV Series</a>
            <a routerLink="/anime">Anime</a>
          </nav>
        </div>

        <div class="cv-footer-col">
          <h4>Info</h4>
          <nav>
            <a routerLink="/about">About</a>
            <a routerLink="/contact">Contact</a>
            <a routerLink="/terms">Terms & Privacy</a>
          </nav>
        </div>

      </div>

      <div class="cv-footer-bottom">
        <p>&copy; 2026 CineVault Labs. All rights reserved.</p>
      </div>
    </footer>
  `,
  styles: [`
    .cv-footer {
      background: var(--cv-obsidian-900);
      border-top: 1px solid var(--cv-obsidian-700);
      padding: 80px 0 40px;
      color: var(--cv-bone-300);
      transition: background-color 0.3s ease;
    }

    .cv-footer-container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 0 4%;
      display: grid;
      grid-template-columns: 2fr 1fr 1fr;
      gap: 48px;

      @media (max-width: 768px) {
        grid-template-columns: 1fr;
        text-align: center;
      }
    }

    .cv-footer-col {
      display: flex;
      flex-direction: column;
      gap: 20px;

      h4 {
        color: var(--cv-bone-100);
        font-size: 1.1rem;
        font-weight: 700;
        margin-bottom: 8px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      nav {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      a {
        color: var(--cv-bone-300);
        text-decoration: none;
        transition: color 0.3s ease;
        &:hover { color: var(--cv-crimson-400); }
      }
    }

    .cv-logo {
      font-size: 1.8rem;
      font-weight: 800;
      color: var(--cv-bone-100);
      text-decoration: none;
      span { color: var(--cv-crimson-500); }
    }

    .cv-tagline {
      font-size: 1rem;
      line-height: 1.6;
    }

    .cv-trust-line {
      font-size: 0.85rem;
      color: var(--cv-bone-500);
      font-weight: 600;
    }

    .cv-footer-bottom {
      max-width: 1400px;
      margin: 64px auto 0;
      padding: 32px 4% 0;
      border-top: 1px solid rgba(243, 236, 230, 0.05);
      text-align: center;
      font-size: 0.9rem;
      color: var(--cv-bone-500);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FooterComponent {}
