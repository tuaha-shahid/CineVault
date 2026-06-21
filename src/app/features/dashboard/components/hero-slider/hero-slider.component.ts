import { 
  ChangeDetectionStrategy, 
  Component, 
  Input, 
  OnDestroy, 
  OnInit, 
  signal, 
  computed, 
  ElementRef, 
  viewChild 
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { gsap } from 'gsap';

import { MediaItem } from '../../../../core/models/media.model';
import { TmdbImagePipe } from '../../../../shared/pipes/tmdb-image.pipe';
import { GsapParallaxDirective } from '../../../../shared/directives/gsap-parallax.directive';
import { GsapFadeInDirective } from '../../../../shared/directives/gsap-fade-in.directive';

@Component({
  selector: 'app-hero-slider',
  standalone: true,
  imports: [
    CommonModule, 
    RouterLink, 
    TmdbImagePipe, 
    GsapParallaxDirective, 
    GsapFadeInDirective
  ],
  templateUrl: './hero-slider.component.html',
  styleUrl: './hero-slider.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeroSliderComponent implements OnInit, OnDestroy {
  @Input({ required: true }) items: MediaItem[] = [];

  readonly currentIndex = signal(0);
  readonly currentItem = computed(() => this.items[this.currentIndex()]);
  
  // Element references for animation
  private textBlock = viewChild<ElementRef>('textBlock');
  
  private intervalId?: any;
  private currentTween: gsap.core.Tween | null = null;

  ngOnInit(): void {
    this.startAutoAdvance();
  }

  private startAutoAdvance(): void {
    this.intervalId = setInterval(() => {
      this.next();
    }, 7000);
  }

  private stopAutoAdvance(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  next(): void {
    const nextIdx = (this.currentIndex() + 1) % this.items.length;
    this.goToSlide(nextIdx);
  }

  prev(): void {
    const prevIdx = (this.currentIndex() - 1 + this.items.length) % this.items.length;
    this.goToSlide(prevIdx);
  }

  goToSlide(index: number): void {
    if (this.currentIndex() === index) return;
    
    // Animate text transition
    this.animateTransition(() => {
      this.currentIndex.set(index);
    });
    
    // Reset timer on user interaction
    this.stopAutoAdvance();
    this.startAutoAdvance();
  }

  private animateTransition(updateFn: () => void): void {
    const el = this.textBlock()?.nativeElement;
    if (!el) {
      updateFn();
      return;
    }

    // Kill any existing tween to prevent overlaps
    if (this.currentTween) {
      this.currentTween.kill();
    }

    // Modern "out-and-in" feel
    this.currentTween = gsap.to(el, {
      opacity: 0,
      x: 24,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        updateFn();
        this.currentTween = gsap.fromTo(el, 
          { opacity: 0, x: -24 },
          { 
            opacity: 1, 
            x: 0, 
            duration: 0.6, 
            ease: 'power2.out' 
          }
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.stopAutoAdvance();
    if (this.currentTween) {
      this.currentTween.kill();
      this.currentTween = null;
    }
  }
}
