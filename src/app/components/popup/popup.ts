import { Component, HostListener, input, signal } from '@angular/core';
import { C_PopUpButton } from './popup.models';
import { ICONS } from '../icons';

@Component({
  selector: 'app-popup',
  imports: [],
  templateUrl: './popup.html',
  styleUrl: './popup.css',
})
export class Popup {
  protected readonly _Icons = ICONS;

  _Title = input<string>('');
  _TabTitle = input<string>('');
  _ButtonsList = input<C_PopUpButton[]>([]);
  _CanCollapse = input<boolean>(true);
  _PopUpWidth = input<string>('45rem');

  isCollapsed = signal(false);
  isVisible = signal(false);

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.isVisible() && !this.isCollapsed()) this.close();
  }

  onOverlayClick() {
    this.isCollapsed.set(true); // ← collapse to bottom tab
  }

  onTabClick() {
    this.isCollapsed.set(false); // ← slide back up
  }

  close() {
    this.isVisible.set(false);
    this.isCollapsed.set(false);
  }

  open() {
    this.isVisible.set(true);
    this.isCollapsed.set(false);
  }
}
