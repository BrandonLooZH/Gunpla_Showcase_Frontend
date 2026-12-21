import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { I_CarouselSlide, I_CarouselSlideEvent } from '../carousel.models';

export interface I_LogoSlide extends I_CarouselSlide {
  _Style?: Record<string, string | number>;
}

@Component({
  imports: [],
  selector: 'app-carousel-design-5',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './carousel-design-5.css',
  templateUrl: './carousel-design-5.html',
})
export class CarouselDesign5 {
  readonly slides = input.required<I_LogoSlide[]>();
  /** Seconds for one full set to scroll past. */
  readonly duration = input(26);
  /** 'mask' = _ImagePath is a one-colour glyph tinted with the text colour; 'image' = show it as a normal image (photos, coloured logos). */
  readonly imageMode = input<'mask' | 'image'>('mask');
  readonly slideClick = output<I_CarouselSlideEvent>();
  readonly copies = [0, 1, 2];

  protected fire(e: Event, s: I_LogoSlide, i: number, kind: 'click' | 'enter' | 'leave') {
    const ev: I_CarouselSlideEvent = {
      _Slide: s,
      _Index: i,
      _Native: e as MouseEvent | PointerEvent,
    };
    if (s._OnClick) {
      console.log('Have On Click');
      if (kind === 'click') {
        console.log('Clicked');
        s._OnClick?.(ev);
        this.slideClick.emit(ev);
      } else if (kind === 'enter') {
        console.log('Hover Enter');
        s._OnHoverStart?.(ev);
      } else {
        console.log("Hover Exit");
        s._OnHoverEnd?.(ev);
      }
    }else{
      console.log("No On Click");
    }
  }
}
