import { Directive, ElementRef, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { gsap } from 'gsap';

@Directive({
  selector: '[cvFadeIn]',
  standalone: true
})
export class GsapFadeInDirective implements OnInit, OnDestroy {
  @Input() cvFadeInDelay = 0;

  private readonly el = inject(ElementRef);
  private tween: gsap.core.Tween | null = null;

  ngOnInit(): void {
    this.tween = gsap.from(this.el.nativeElement, {
      opacity: 0,
      y: 24,
      duration: 0.8,
      delay: this.cvFadeInDelay,
      ease: 'power2.out'
    });
  }

  ngOnDestroy(): void {
    if (this.tween) {
      this.tween.kill();
      this.tween = null;
    }
  }
}
