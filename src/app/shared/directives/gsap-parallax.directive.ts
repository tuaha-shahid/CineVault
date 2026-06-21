import { Directive, ElementRef, Input, OnDestroy, OnInit, inject, NgZone } from '@angular/core';
import { gsap } from 'gsap';

@Directive({
  selector: '[cvParallax]',
  standalone: true
})
export class GsapParallaxDirective implements OnInit, OnDestroy {
  @Input() cvParallaxStrength = 0.35;

  private readonly el = inject(ElementRef);
  private readonly ngZone = inject(NgZone);
  private setter: any = null;
  private scrollRef = () => this.onScroll();

  ngOnInit(): void {
    // Prep the setter for vertical translation
    this.setter = gsap.quickSetter(this.el.nativeElement, 'y', 'px');

    // Attach scroll listener outside Angular zone to avoid triggering change detection
    this.ngZone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.scrollRef, { passive: true });
    });
  }

  private onScroll(): void {
    if (!this.setter) return;

    // Direct DOM manipulation for maximum performance
    const scrollY = window.scrollY;
    this.setter(scrollY * this.cvParallaxStrength);
  }

  ngOnDestroy(): void {
    // Remove listener using same reference
    window.removeEventListener('scroll', this.scrollRef);
    
    // Clear references
    this.setter = null;
  }
}
