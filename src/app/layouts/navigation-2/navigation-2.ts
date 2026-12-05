import { Component, OnInit, inject, computed, input, signal, viewChild } from '@angular/core';
import { CommonModule, NgClass } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { PopoverModule, PopoverAnchorDirective } from '@progress/kendo-angular-tooltip';
import {ICONS} from '../../components/icons';
import { C_PageRoute, SettingsOptionsService, C_SettingsOption } from '../navigation.model';
import { NavigationService, NavPosition } from '../service/navigation.service.ts';
import { LoginServices } from '../../components/login/service/login-services.services';

@Component({
  selector: 'app-navigation-2',
  imports: [NgClass, RouterOutlet, RouterLink, RouterLinkActive, PopoverModule],
  templateUrl: './navigation-2.html',
  styleUrl: './navigation-2.css',
})
export class Navigation2 implements OnInit {
  private _Router = inject(Router);
  private _SettingsService = inject(SettingsOptionsService);
  private _LoginServices = inject(LoginServices);

  // ----- Brand -----
  protected _BrandTitle = 'Gunpla Showcase';
  protected _HomeLink = '/';
  protected _LogoIcon = ICONS.dashboard;
  protected _ChevronIcon = 'k-i-arrow-chevron-down';

  // ----- Navigation: the child routes of this layout that have data.title -----
  protected _Paths: C_PageRoute[] =
    this._Router.config
      .find((r) => r.component === Navigation2)
      ?.children?.filter((c) => !!c.data?.['title'])
      .map((c) => new C_PageRoute(c.path ?? '', c.data?.['title'], c.data?.['icon'])) ?? [];

  // ----- User -----
  protected _User = signal({ name: 'Guest', role: 'Guest', avatarUrl: '' });
  protected _UserInitial = computed(() => this._User().name.charAt(0).toUpperCase());

  protected _MenuItems = this._SettingsService._Options;

  // ----- User menu popover -----
  private _Anchor = viewChild(PopoverAnchorDirective);

  ngOnInit(): void {
    // Menu items are looked up by id, so reordering the menu can't break this
    const item = (id: string) => this._MenuItems().find((i) => i._Id === id);

    const profile = item('profile');
    if (profile) profile._ToPublic = !this._LoginServices.isGuest;

    const logout = item('logout');
    if (logout) {
      logout._Action = () => {
        this._LoginServices.logout();
        this._Router.navigate(['/login']);
      };
    }

    // A guest has no token: decodeToken returns null, so fall back to "Guest"
    const payload = this.decodeToken(localStorage.getItem('access_token') ?? '');
    this._User.set({
      name: payload?.name || 'Guest',
      role: payload?.role || 'Guest',
      avatarUrl: '',
    });
  }

  protected _ToggleMenu(): void {
    this._Anchor()?.toggle();
  }

  protected _CloseMenu(): void {
    this._Anchor()?.hide();
  }

  protected _SelectItem(menuItem: C_SettingsOption): void {
    menuItem._Action();
    this._CloseMenu();
  }

  decodeToken(token: string): any | null {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }
}
