import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  standalone: true,
  template: `
    <div class="static-page">
      <h1>About CineVault</h1>
      <p>CineVault is a premium, ad-free streaming experience built for enthusiasts.</p>
      <p>Powered by high-performance Angular 20 and GSAP motion design.</p>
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
export class AboutComponent {}
