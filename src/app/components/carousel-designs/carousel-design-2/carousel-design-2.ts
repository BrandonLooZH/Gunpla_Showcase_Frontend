import {
  Component,
  ElementRef,
  computed,
  effect,
  input,
  signal,
  viewChild,
  output,
} from '@angular/core';
import { I_CarouselSlide } from '../carousel.models';

@Component({
  selector: 'app-carousel-design-2',
  imports: [],
  templateUrl: './carousel-design-2.html',
  styleUrl: './carousel-design-2.css',
})
export class CarouselDesign2 {
  _Slides = input.required<I_CarouselSlide[]>();
  _Label = input('Carousel');
  _MinCardWidth = input(12); // rem: a card never gets narrower than this
  _MaxPerView = input(5);

  private track = viewChild<ElementRef<HTMLElement>>('track'); // optional, not .required

  readonly perView = signal(this.calcPerView());
  readonly index = signal(0);
  readonly paused = signal(false);

  readonly maxIndex = computed(() => Math.max(0, this._Slides().length - this.perView()));
  readonly dots = computed(() => Array.from({ length: this.maxIndex() + 1 }, (_, i) => i));

  constructor() {
    // Auto-advance: the slide at the current position decides how long to wait
    // (_ToNextInterval, ms). No interval on it = no auto-advance from that point.
    effect((onCleanup) => {
      const el = this.track()?.nativeElement;
      if (!el || typeof ResizeObserver === 'undefined') return;

      const measure = () => {
        const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const minPx = this._MinCardWidth() * rootPx;
        const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
        const fit = Math.floor((el.clientWidth + gap) / (minPx + gap));
        const pv = Math.max(1, Math.min(fit, this._MaxPerView()));

        this.perView.set(pv);
        this.index.update((i) => Math.min(i, this.maxIndex()));
      };

      measure();
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      onCleanup(() => ro.disconnect());
    });
  }

  go(i: number) {
    this.index.set(Math.max(0, Math.min(i, this.maxIndex())));
  }

  activate(s: I_CarouselSlide, i: number, e?: MouseEvent) {
    s._OnClick?.({ _Slide: s, _Index: i, _Native: e });
  }

  hoverStart(s: I_CarouselSlide, i: number, e: PointerEvent) {
    s._OnHoverStart?.({ _Slide: s, _Index: i, _Native: e });
  }

  hoverEnd(s: I_CarouselSlide, i: number, e: PointerEvent) {
    s._OnHoverEnd?.({ _Slide: s, _Index: i, _Native: e });
  }

  play(e: Event) {
    const v = (e.currentTarget as HTMLElement).querySelector('video');
    if (!v) return;
    v.muted = true;
    v.play().catch(() => {});
  }

  stop(e: Event) {
    const v = (e.currentTarget as HTMLElement).querySelector('video');
    if (!v) return;
    v.pause();
    v.currentTime = 0;
  }

  initial(s: I_CarouselSlide): string {
    return Array.from(s._Title.trim())[0]?.toUpperCase() ?? '?';
  }

  edit(s: I_CarouselSlide, i: number, e: MouseEvent) {
    e.stopPropagation(); // don't trigger the card's own _OnClick
    s._OnEdit?.({ _Slide: s, _Index: i, _Native: e });
  }

  private calcPerView(): number {
    if (typeof window === 'undefined') return 5;
    const w = window.innerWidth;
    if (w < 600) return 1;
    if (w < 900) return 2;
    if (w < 1200) return 3;
    return 5;
  }

  private prefersReducedMotion(): boolean {
    return (
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
}
