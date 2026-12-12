import { Injectable, signal } from '@angular/core';
import { ICONS } from '../components/icons';

// ================= Nav items =================
export class C_PageRoute {
  _Path: string;
  _Title: string;
  _Icon: string;
  _CanShow: boolean = true;
  _DropdownRoutes: C_PageRoute[] = [];
  _QueryParams?: Record<string, string | number>;
  _Disabled: boolean = false;
  _Image: string;
  _OnClick?: () => void;

  constructor(
    path: string,
    title: string,
    icon: string = '',
    canShow: boolean = true,
    dropdownRoutes: C_PageRoute[] = [],
    queryParams?: Record<string, string | number>,
    disabled: boolean = false,
    image: string = '',
    onClick?: () => void,
  ) {
    this._Path = path;
    this._Title = title;
    this._Icon = icon;
    this._CanShow = canShow;
    this._DropdownRoutes = dropdownRoutes;
    this._QueryParams = queryParams;
    this._Disabled = disabled;
    this._Image = image;
    this._OnClick = onClick;
  }
}

// ================= User menu =================
export class C_SettingsOption {
  constructor(
    public _Id: string,
    public _Label: string,
    public _Icon: string,
    public _Action: () => void,
    public _ToPublic: boolean = true,
  ) {}
}

@Injectable({ providedIn: 'root' })
export class SettingsOptionsService {
  _Options = signal<C_SettingsOption[]>([
    new C_SettingsOption('profile', 'Edit Profile', ICONS.user, () => this._OnEditProfile()),
    new C_SettingsOption('theme', 'Toggle Theme', ICONS.gears, () => this._OnToggleTheme()),
    new C_SettingsOption('logout', 'Logout', ICONS.logout, () => this._OnLogout()),
  ]);

  private _OnEditProfile(): void {
    // TODO: navigate to profile page or open a dialog
  }

  private _OnToggleTheme(): void {
    // TODO: call your theme service once you have one
  }

  private _OnLogout(): void {
    // TODO: call your auth service's logout method
  }
}

export interface NavUser {
  name: string;
  role: string;
  avatarUrl: string;
}

// ================= Popovers =================
/** Minimal shape of Kendo's PopoverAnchorDirective that the nav code uses */
export interface PopoverAnchorLike {
  show(): void;
  hide(): void;
  toggle(): void;
}
