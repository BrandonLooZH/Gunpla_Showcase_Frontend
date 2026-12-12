import {
  Component,
  ElementRef,
  effect,
  input,
  signal,
  viewChild,
  viewChildren,
  linkedSignal,
} from '@angular/core';
import { I_CarouselSlide } from '../carousel.models';

@Component({
  selector: 'app-carousel-design-3',
  imports: [],
  templateUrl: './carousel-design-3.html',
  styleUrl: './carousel-design-3.css',
})
export class CarouselDesign3 {
  _Slides = input.required<I_CarouselSlide[]>();
  _Label = input('Featured');

  // add linkedSignal to the @angular/core import, then replace the index line
  readonly index = linkedSignal({ source: this._Slides, computation: () => 0 });
  readonly paused = signal(false);

  private listEl = viewChild<ElementRef<HTMLElement>>('list');
  private itemEls = viewChildren<ElementRef<HTMLElement>>('item');
  private videoEls = viewChildren<ElementRef<HTMLVideoElement>>('video');

  constructor() {
    // keep the active item in view inside the side list
    effect(() => {
      const active = this.index();
      const slides = this._Slides();

      for (const ref of this.videoEls()) {
        const v = ref.nativeElement;
        const i = Number(v.dataset['index']);

        if (i === active) {
          v.muted = slides[i]?._IsVideoMuted ?? true;
          v.play().catch(() => {
            // browser blocked unmuted autoplay: fall back to silent playback
            v.muted = true;
            v.play().catch(() => {});
          });
        } else {
          v.pause();
          v.currentTime = 0;
        }
      }
    });
  }

  current(): I_CarouselSlide | null {
    return this._Slides()[this.index()] ?? null;
  }

  /** _ToNextInterval is in SECONDS here (your data uses 5). No value = no auto-advance. */
  hasTimer(s: I_CarouselSlide): boolean {
    return (s._ToNextInterval ?? 0) > 0 && this._Slides().length > 1;
  }

  select(i: number) {
    this.index.set(i);
  }

  next() {
    const n = this._Slides().length;
    if (n < 2) return;
    this.index.set((this.index() + 1) % n);
  }

  initial(s: I_CarouselSlide): string {
    return s._Title.trim().charAt(0).toUpperCase();
  }

  activate(e: MouseEvent) {
    const s = this.current();
    s?._OnClick?.({ _Slide: s, _Index: this.index(), _Native: e });
  }

  hoverStart(e: PointerEvent) {
    const s = this.current();
    s?._OnHoverStart?.({ _Slide: s, _Index: this.index(), _Native: e });
  }

  hoverEnd(e: PointerEvent) {
    const s = this.current();
    s?._OnHoverEnd?.({ _Slide: s, _Index: this.index(), _Native: e });
  }
}
