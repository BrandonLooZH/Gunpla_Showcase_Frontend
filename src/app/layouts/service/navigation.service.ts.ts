import { Injectable, computed, effect, signal } from '@angular/core';

export type NavPosition = 'top' | 'bottom' | 'left' | 'right';

const STORAGE_KEY = 'nav-position';
const VALID: NavPosition[] = ['top', 'bottom', 'left', 'right'];
const COLLAPSE_KEY = 'nav-collapsed';

@Injectable({ providedIn: 'root' })
export class NavigationService {
  _Position = signal<NavPosition>(this._Load());

  _IsVertical = computed(() => this._Position() === 'left' || this._Position() === 'right');

  _Collapsed = signal<boolean>(localStorage.getItem(COLLAPSE_KEY) === 'true');
  /** Only meaningful for left/right; top/bottom ignore it */
  _IsCollapsed = computed(() => this._IsVertical() && this._Collapsed());

  /** Popover should open away from the nav, toward the content */
  _PopoverPosition = computed<'top' | 'bottom' | 'left' | 'right'>(() => {
    switch (this._Position()) {
      case 'top':
        return 'bottom';
      case 'bottom':
        return 'top';
      case 'left':
        return 'right';
      case 'right':
        return 'left';
    }
  });

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, this._Position()));
    effect(() => localStorage.setItem(COLLAPSE_KEY, String(this._Collapsed())));
  }

  _Set(position: NavPosition): void {
    this._Position.set(position);
  }

  _ToggleCollapsed(): void {
    this._Collapsed.update((v) => !v);
  }

  private _Load(): NavPosition {
    const saved = localStorage.getItem(STORAGE_KEY) as NavPosition | null;
    return saved && VALID.includes(saved) ? saved : 'top';
  }
}
