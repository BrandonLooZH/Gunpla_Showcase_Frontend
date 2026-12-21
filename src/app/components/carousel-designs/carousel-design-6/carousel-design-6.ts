import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { I_CarouselSlide, I_CarouselSlideEvent } from '../carousel.models';
import { RevealDirective } from './reveal-directive';

export interface I_FeatureSlide extends I_CarouselSlide {
  /** Optional. The 4-item grid is hidden when empty. */
  _Labels?: string[];
  _ItemCaption?: string;
  /** Optional caption under each label (same order as `_Labels`). Falls back to `_ItemCaption`. */
  _LabelCaptions?: string[];
  /** Optional. When present, the glass chart card is shown over the image. */
  _Chart?: { tag: string; bars: number[]; highlight: number; guide: number };
}

const EMPTY: I_FeatureSlide = { _Title: '' };

@Component({
  imports: [RevealDirective],
  selector: 'app-carousel-design-6',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[style.--n]': 'slides().length || 1' },
  styleUrl: './carousel-design-6.css',
  templateUrl: './carousel-design-6.html',
})
export class CarouselDesign6 implements OnDestroy {
  readonly slides = input.required<I_FeatureSlide[]>();
  readonly slideChange = output<I_CarouselSlideEvent>();
  readonly slideClick = output<I_CarouselSlideEvent>();

  /** Floating nav (logo + menu on the left, Sign In / Contact Sales on the right) over the top of the section. */
  readonly showNav = input(false);
  readonly brand = input('Halden');
  readonly signInClick = output<MouseEvent>();
  readonly contactClick = output<MouseEvent>();
  readonly menuClick = output<MouseEvent>();
  /** Weekday labels under the chart bars. */
  readonly days = input(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  protected readonly cols = [0, 1, 2, 3, 4, 5, 6];

  /** Active tab (drives slab + progress). */
  readonly cur = signal(0);
  /** Slide whose content is on screen; lags `cur` during the blur swap. */
  readonly view = signal(0);
  readonly swapping = signal(false);
  /** Falls back to an empty slide while the data is still loading. */
  protected shown = () => this.slides()[this.view()] ?? EMPTY;

  private pg = viewChild.required<ElementRef<HTMLElement>>('pg');
  private fr = viewChild.required<ElementRef<HTMLElement>>('fr');
  private img = viewChild.required<ElementRef<HTMLElement>>('img');
  /** Only exists while the current slide has a `_Chart`. */
  private cc = viewChild<ElementRef<HTMLElement>>('cc');
  private zone = inject(NgZone);
  private auto = true;
  private paused = false;
  private ready = false;
  private prevCount = 0;
  private anim: Animation | null = null;
  private timer = 0;
  private cleanups: (() => void)[] = [];

  constructor() {
    // Slides usually arrive after first render (async data), so react to them instead of reading once.
    effect(() => {
      const n = this.slides().length;
      untracked(() => {
        if (this.prevCount === 0 && n > 0) {
          const i = Math.max(
            0,
            this.slides().findIndex((s) => s._Selected),
          );
          this.cur.set(i);
          this.view.set(i);
        } else if (this.cur() > n - 1) {
          const last = Math.max(0, n - 1);
          this.cur.set(last);
          this.view.set(last);
        }
        this.prevCount = n;
        if (this.ready) this.zone.runOutsideAngular(() => this.startProgress());
      });
    });

    afterNextRender(() => {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        this.auto = false;
        this.pg().nativeElement.style.opacity = '0';
      }
      this.ready = true;
      this.zone.runOutsideAngular(() => {
        if (!reduced) this.startProgress();
        const fr = this.fr().nativeElement,
          img = this.img().nativeElement;
        const move = (e: PointerEvent) => {
          const r = fr.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 2 - 1,
            y = ((e.clientY - r.top) / r.height) * 2 - 1;
          img.style.transform = `translate(${-x * 10}px,${-y * 10}px)`;
          const cc = this.cc()?.nativeElement;
          if (cc)
            cc.style.transform = `perspective(700px) translate(${x * 14}px,${y * 14}px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)`;
        };
        const leave = () => {
          img.style.transform = '';
          const cc = this.cc()?.nativeElement;
          if (cc) cc.style.transform = '';
        };
        fr.addEventListener('pointermove', move);
        fr.addEventListener('pointerleave', leave);
        this.cleanups.push(() => {
          fr.removeEventListener('pointermove', move);
          fr.removeEventListener('pointerleave', leave);
        });
      });
    });
  }

  ngOnDestroy() {
    clearTimeout(this.timer);
    this.anim?.cancel();
    this.cleanups.forEach((f) => f());
  }

  pick(e: MouseEvent, i: number) {
    const ev = this.event(i, e);
    ev._Slide._OnClick?.(ev);
    this.slideClick.emit(ev);
    this.auto = false;
    this.anim?.cancel();
    this.pg().nativeElement.style.opacity = '0';
    this.go(i);
  }

  hover(e: PointerEvent, i: number, enter: boolean) {
    const ev = this.event(i, e);
    enter ? ev._Slide._OnHoverStart?.(ev) : ev._Slide._OnHoverEnd?.(ev);
  }

  pause(on: boolean) {
    this.paused = on;
    if (this.anim) on ? this.anim.pause() : this.anim.play();
  }

  private event(i: number, e?: MouseEvent | PointerEvent): I_CarouselSlideEvent {
    return { _Slide: this.slides()[i], _Index: i, _Native: e };
  }

  private go(n: number) {
    if (n === this.cur()) return;
    this.cur.set(n);
    this.swapping.set(true);
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.view.set(n);
      this.swapping.set(false);
    }, 280);
    this.slideChange.emit(this.event(n));
    this.zone.runOutsideAngular(() => this.startProgress());
  }

  private startProgress() {
    this.anim?.cancel();
    const list = this.slides();
    const s = list[this.cur()];
    if (!this.auto || !s || list.length < 2) return;
    // _ToNextInterval is in SECONDS (matches the Dashboard's `_ToNextInterval: 5`). Default 4.2 s.
    const ms = (s._ToNextInterval ?? 4.2) * 1000;
    this.anim = this.pg().nativeElement.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: ms, fill: 'forwards', easing: 'linear' },
    );
    this.anim.onfinish = () =>
      this.zone.run(() => this.go((this.cur() + 1) % this.slides().length));
    if (this.paused) this.anim.pause();
  }
}
