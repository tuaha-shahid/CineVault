import { Directive, ElementRef, OnDestroy, AfterViewInit, inject } from '@angular/core';
import { gsap } from 'gsap';

@Directive({
  selector: '[cvStaggerGrid]',
  standalone: true
})
export class GsapStaggerGridDirective implements AfterViewInit, OnDestroy {
  private readonly el = inject(ElementRef);
  private timeline: gsap.core.Timeline | null = null;
  private observer: IntersectionObserver | null = null;

  ngAfterViewInit(): void {
    this.setupObserver();
  }

  private setupObserver(): void {
    this.observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        this.animate();
        this.observer?.disconnect();
      }
    }, {
      threshold: 0.15
    });

    this.observer.observe(this.el.nativeElement);
  }

  private animate(): void {
    // Discovery of children with [cvStaggerItem]
    const children = this.el.nativeElement.querySelectorAll('[cvStaggerItem]');
    
    if (children.length === 0) return;

    this.timeline = gsap.timeline();
    this.timeline.from(children, {
      opacity: 0,
      y: 32,
      scale: 0.96,
      duration: 0.6,
      stagger: {
        amount: 0.5,
        from: 'start'
      },
      ease: 'back.out(1.2)'
    });
  }

  ngOnDestroy(): void {
    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
}
