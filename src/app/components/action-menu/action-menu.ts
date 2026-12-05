import {
  Component,
  ElementRef,
  HostListener,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { KENDO_ICON } from '@progress/kendo-angular-icons';

export interface ActionItem {
  // exported so the components that open the menu can import it
  label: string;
  icon?: string;
  danger?: boolean;
  visible?: boolean;
  action: () => void;
}

@Component({
  selector: 'app-action-menu',
  imports: [KENDO_ICON],
  templateUrl: './action-menu.html',
  styleUrl: './action-menu.css',
})
export class ActionMenu {
  items = input<ActionItem[]>([]);
  position = input<{ x: number; y: number } | null>(null);
  visible = input<boolean>(false);

  close = output<void>();

  private menu = viewChild<ElementRef<HTMLElement>>('menu');

  constructor() {
    // move focus into the menu when it opens so keyboard users can use it
    effect(() => {
      this.menu()?.nativeElement.querySelector<HTMLElement>('.menu-item')?.focus();
    });
  }

  onClick(event: MouseEvent, item: ActionItem) {
    event.stopPropagation();
    item.action();
    this.close.emit();
  }

  // only react while open, instead of firing close on every click in the app
  @HostListener('document:click')
  onOutsideClick() {
    if (this.visible()) this.close.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.visible()) this.close.emit();
  }

  onKeydown(e: KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();

    const buttons = Array.from(
      this.menu()?.nativeElement.querySelectorAll<HTMLElement>('.menu-item') ?? [],
    );
    if (!buttons.length) return;

    const i = buttons.indexOf(document.activeElement as HTMLElement);
    const down = e.key === 'ArrowDown';
    const next =
      i === -1
        ? down
          ? 0
          : buttons.length - 1
        : (i + (down ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
  }
}
