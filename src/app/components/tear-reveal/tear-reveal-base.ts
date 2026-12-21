import { Directive, ElementRef, NgZone, OnDestroy, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { TearRevealEngine } from './tear-reveal-engine';

/**
 * A "surface" image that tears away under the pointer to reveal another image underneath.
 * Shared logic for the tear-reveal designs; each design picks its variant and tear lifetime.
 */
@Directive()
export abstract class TearRevealBase implements OnDestroy {
  /** The layer that gets torn (the printed paper). */
  readonly surfaceSrc = input.required<string>();
  /** The layer revealed underneath. */
  readonly revealSrc = input.required<string>();
  /** Optional cut-out drawn on top of the opening (design 1 only). */
  readonly overlaySrc = input<string | null>(null);
  /** Small image shown while WebGL / textures load. */
  readonly placeholderSrc = input<string | null>(null);

  protected abstract readonly variant: 0 | 1;
  protected abstract readonly tearLife: number;

  protected readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('cv');
  protected readonly failed = signal(false);
  /** Used by the host `[style.background-image]` binding. */
  readonly bg = computed(() => {
    const src = this.failed() ? this.surfaceSrc() : this.placeholderSrc();
    return src ? `url("${src}")` : null;
  });

  private zone = inject(NgZone);
  protected host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private engine?: TearRevealEngine;

  constructor() {
    afterNextRender(() => this.zone.runOutsideAngular(() => {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fail = () => this.zone.run(() => this.failed.set(true));
      const e = new TearRevealEngine(
        this.canvas().nativeElement, this.host, this.variant,
        [this.surfaceSrc(), this.revealSrc(), this.variant === 0 ? this.overlaySrc() : null],
        this.tearLife, reduced,
      );
      if (e.failed) fail(); else e.onFail = fail;
      this.engine = e;
    }));
  }

  ngOnDestroy() { this.engine?.destroy(); }
}