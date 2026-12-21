import {
  Directive,
  ElementRef,
  NgZone,
  OnDestroy,
  afterNextRender,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
// import { inView } from './in-view';

/** Calls `cb` once when `el` first scrolls into view. Returns a cleanup function. */
export function inView(el: Element, cb: () => void, threshold = 0.15): () => void {
  const io = new IntersectionObserver(
    (es) => {
      if (es.some((e) => e.isIntersecting)) {
        cb();
        io.disconnect();
      }
    },
    { threshold },
  );
  io.observe(el);
  return () => io.disconnect();
}

/** Fades + rises the element into place the first time it scrolls into view. `appReveal="0.1"` = delay in seconds. */
@Directive({ selector: '[appReveal]', standalone: true })
export class RevealDirective implements OnDestroy {
  readonly delay = input(0, {
    alias: 'appReveal',
    transform: (v: unknown) => numberAttribute(v, 0),
  });
  private el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private stop?: () => void;
  private reduced =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    if (!this.reduced) this.el.style.opacity = '0';
    afterNextRender(() => {
      if (this.reduced) return;
      this.stop = inView(this.el, () => {
        this.el.style.opacity = '';
        this.el.animate(
          [
            { opacity: 0, transform: 'translateY(26px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 900,
            delay: (this.delay() || 0) * 1000,
            easing: 'cubic-bezier(.2,.8,.2,1)',
            fill: 'backwards',
          },
        );
      });
    });
  }
  ngOnDestroy() {
    this.stop?.();
  }
}
