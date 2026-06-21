import { Component } from '@angular/core';

@Component({
  selector: 'app-contact',
  standalone: true,
  template: `
    <div class="static-page">
      <h1>Contact Us</h1>
      <p>Questions? Feedback? Reach out at <strong>support&#64;cinevault.io</strong></p>
      <p>We typically respond within 24 hours.</p>
    </div>
  `,
  styles: [`
    .static-page {
      padding: 120px 4% 80px;
      max-width: 800px;
      margin: 0 auto;
      color: var(--cv-bone-100);
      line-height: 1.6;
    }
    h1 { font-size: 3rem; margin-bottom: 2rem; color: var(--cv-crimson-500); }
  `]
})
export class ContactComponent {}
