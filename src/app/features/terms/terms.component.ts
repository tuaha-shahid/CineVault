import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="cv-legal-page">
      <div class="cv-legal-content">
        <h1>Terms of Service & Privacy</h1>
        <p class="cv-last-updated">Last Updated: June 2026</p>

        <section>
          <h2>1. Introduction</h2>
          <p>Welcome to CineVault. By accessing or using our service, you agree to be bound by these terms. CineVault is an educational project demonstrating modern Angular architecture and movie streaming UI patterns.</p>
        </section>

        <section>
          <h2>2. Data Usage</h2>
          <p>We use the TMDB API to provide media information. All images and metadata are the property of their respective owners. This application does not store personal user data in the current version.</p>
        </section>

        <section>
          <h2>3. Streaming Policy</h2>
          <p>CineVault provides a UI for media discovery. The integrated player is for demonstration purposes using open-source HLS streams. We do not host or distribute pirated content.</p>
        </section>

        <section>
          <h2>4. Contact</h2>
          <p>For inquiries regarding this demonstration project, please contact the repository owner on GitHub.</p>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .cv-legal-page {
      padding: 120px 6% 80px;
      min-height: 100vh;
      background: var(--cv-obsidian-950);
      color: var(--cv-bone-200);
      line-height: 1.6;
    }

    .cv-legal-content {
      max-width: 800px;
      margin: 0 auto;

      h1 {
        font-size: 3rem;
        font-weight: 800;
        margin-bottom: 8px;
        color: white;
      }

      .cv-last-updated {
        color: var(--cv-crimson-400);
        font-weight: 600;
        margin-bottom: 48px;
      }

      section {
        margin-bottom: 40px;

        h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 16px;
          color: white;
        }

        p {
          color: var(--cv-bone-300);
        }
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TermsComponent {}
