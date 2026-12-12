export interface I_CarouselSlideEvent {
  _Slide: I_CarouselSlide;
  _Index: number;
  _Native?: MouseEvent | PointerEvent;
}

export interface I_CarouselSlide {
  _Title: string;
  _TitleColor?: string;
  _Subtitle?: string;
  _SubtitleColor?: string;
  _DiscriptionIcon?: string;
  _Description?: string;
  _ImagePath?: string;
  _VideoPath?: string;
  _IsVideoMuted?: boolean;
  _ToNextInterval?: number;
  _Selected?: boolean;

  // per-slide actions, all optional
  _OnClick?: (event: I_CarouselSlideEvent) => void;
  _OnEdit?: (event: I_CarouselSlideEvent) => void;
  _OnHoverStart?: (event: I_CarouselSlideEvent) => void;
  _OnHoverEnd?: (event: I_CarouselSlideEvent) => void;
}
