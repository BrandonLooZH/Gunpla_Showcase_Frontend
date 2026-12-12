import { Injectable, Type, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  C_PageRoute,
  C_SettingsOption,
  NavUser,
  PopoverAnchorLike,
  SettingsOptionsService,
} from '../navigation.model';
import { LoginServices } from '../../components/login/service/login-services.services';
import { GradesService } from '../../services/grades.service';
import { SeriesService } from '../../services/series.service';
import { GunplaService } from '../../services/gunpla.service';
import { NotificationService } from '../../components/notification/Service/notification.service';

export type NavPosition = 'top' | 'bottom' | 'left' | 'right';

const POSITION_KEY = 'nav-position';
const COLLAPSE_KEY = 'nav-collapsed';
const VALID_POSITIONS: NavPosition[] = ['top', 'bottom', 'left', 'right'];

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private _Router = inject(Router);
  private _SettingsService = inject(SettingsOptionsService);
  private _LoginServices = inject(LoginServices);
  private _GradesService = inject(GradesService);
  private _SeriesService = inject(SeriesService);
  private _GunplaService = inject(GunplaService);
  private _Notification = inject(NotificationService);

  // =====================================================================
  // Setup: every layout calls this once from ngOnInit
  // =====================================================================
  _InitLayout(layout: Type<unknown>): void {
    this._LoadPaths(layout);
    this._LoadDropdownData();
    this._InitUser();
  }

  // =====================================================================
  // Layout state: position and collapsed rail
  // =====================================================================
  _Position = signal<NavPosition>(this._LoadPosition());
  _IsVertical = computed(() => this._Position() === 'left' || this._Position() === 'right');

  _Collapsed = signal<boolean>(localStorage.getItem(COLLAPSE_KEY) === 'true');
  /** Only meaningful for left/right; top/bottom ignore it */
  _IsCollapsed = computed(() => this._IsVertical() && this._Collapsed());

  /** Popovers open away from the nav, toward the content */
  _PopoverPosition = computed<NavPosition>(() => {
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
    effect(() => localStorage.setItem(POSITION_KEY, this._Position()));
    effect(() => localStorage.setItem(COLLAPSE_KEY, String(this._Collapsed())));
  }

  _Set(position: NavPosition): void {
    this._Position.set(position);
  }

  _ToggleCollapsed(): void {
    this._Collapsed.update((v) => !v);
  }

  private _LoadPosition(): NavPosition {
    const saved = localStorage.getItem(POSITION_KEY) as NavPosition | null;
    return saved && VALID_POSITIONS.includes(saved) ? saved : 'top';
  }

  // =====================================================================
  // Nav items: built from the layout's child routes (those with data.title)
  // =====================================================================
  private _BaseRoutes = signal<C_PageRoute[]>([]);
  private _DropdownSources = new Map<string, 'grades' | 'series'>();

  // rebuilt automatically whenever grades or series change
  _Paths = computed(() =>
    this._BaseRoutes().map((route) => {
      const source = this._DropdownSources.get(route._Path);
      return source
        ? new C_PageRoute(
            route._Path,
            route._Title,
            route._Icon,
            route._CanShow,
            this._BuildDropdown(source), // dropdownRoutes
            undefined, // queryParams
            false, // disabled
            route._Image, // image
          )
        : route;
    }),
  );

  private _LoadDropdownData(): void {
    if (this._GradesService.grades().length === 0) {
      this._GradesService.GetAllGrades().subscribe({
        error: (err) => this._Notification.error(err.error?.message ?? 'Failed to load grades'),
      });
    }
    if (this._SeriesService.series().length === 0) {
      this._SeriesService.GetAllSeries().subscribe({
        error: (err) => this._Notification.error(err.error?.message ?? 'Failed to load series'),
      });
    }
    if (this._GunplaService.gunplas().length === 0) {
      this._GunplaService.GetAllGunpla().subscribe({
        error: (err) => this._Notification.error(err.error?.message ?? 'Failed to load gunpla'),
      });
    }
  }

  private _BuildDropdown(source: 'grades' | 'series'): C_PageRoute[] {
    const gunpla = this._GunplaService.gunplas();

    if (source === 'grades') {
      const used = new Set(gunpla.map((x) => x.gunpla_grade));

      return this._GradesService.grades().map((g) => {
        let path: string;
        let params: { grade_id: number } | undefined;

        switch (this._LoginServices.isAdmin) {
          case true:
            path = 'grades';
            params = { grade_id: g.grade_id };
            break;
          case false:
            path = 'gunpla';
            break;
        }

        return new C_PageRoute(
          path,
          g.grade_name,
          undefined,
          true,
          undefined,
          params,
          !used.has(g.grade_id),
          g.grade_image,
          () => {
            this._GunplaService.gradeId.set(g.grade_id);
            this._GunplaService.seriesId.set(null);
          },
        );
      });
    }

    const used = new Set(gunpla.map((x) => x.gunpla_series_id));

    return this._SeriesService.series().map((s) => {
      let path: string;
      let params: { series_id: number } | undefined;

      switch (this._LoginServices.isAdmin) {
        case true:
          path = 'series';
          params = { series_id: s.series_id };
          break;
        case false:
          path = 'gunpla';
          break;
      }

      return new C_PageRoute(
        path,
        s.series_short_form,
        undefined,
        true,
        undefined,
        params,
        !used.has(s.series_id),
        s.series_images?.[0],
        () => {
          this._GunplaService.seriesId.set(s.series_id);
          this._GunplaService.gradeId.set(null);
        },
      );
    });
  }

  private _LoadPaths(layout: Type<unknown>): void {
    const children = this._Router.config.find((r) => r.component === layout)?.children ?? [];

    this._DropdownSources.clear();
    children.forEach((c) => {
      const source = c.data?.['dropdownSource'];
      if (c.data?.['title'] && source) this._DropdownSources.set(c.path ?? '', source);
    });

    this._BaseRoutes.set(
      children
        .filter((c) => !!c.data?.['title'])
        .map(
          (c) =>
            new C_PageRoute(
              c.path ?? '',
              c.data?.['title'],
              c.data?.['icon'],
              c.data?.['canShow'] ?? true,
              (c.data?.['dropdown'] ?? []).map(
                (d: any) => new C_PageRoute(d.path, d.title, d.icon, d.canShow ?? true),
              ),
              undefined, // queryParams
              false, // disabled
              '', // image
              c.path === 'gunpla' ? () => this._ResetGunplaFilter() : undefined,
            ),
        ),
    );
  }

  private _ResetGunplaFilter(): void {
    this._GunplaService.gradeId.set(null);
    this._GunplaService.seriesId.set(null);
  }

  /**
   * True when the current page is one of the route's dropdown pages.
   * Dropdown targets that are also top-level nav items are skipped, since those
   * already have their own button to highlight.
   */
  _IsDropdownActive(route: C_PageRoute): boolean {
    const topLevel = this._Paths();
    return route._DropdownRoutes.some(
      (d) =>
        !topLevel.some((p) => p._Path === d._Path) &&
        this._Router.isActive('/' + d._Path, {
          paths: 'exact',
          queryParams: 'ignored',
          fragment: 'ignored',
          matrixParams: 'ignored',
        }),
    );
  }

  // =====================================================================
  // User + user menu
  // =====================================================================
  _User = signal<NavUser>({ name: 'Unknow Visitor', role: 'Guest', avatarUrl: '' });
  _UserInitial = computed(() => this._User().name.charAt(0).toUpperCase());
  _MenuItems = this._SettingsService._Options;

  private _InitUser(): void {
    const item = (id: string) => this._MenuItems().find((i) => i._Id === id);

    const loggedIn = this._LoginServices.isLoggedIn && !this._LoginServices.isGuest;

    const profile = item('profile');
    if (profile) profile._ToPublic = loggedIn;

    const logout = item('logout');
    if (logout) {
      logout._Label = loggedIn ? 'Logout' : 'Login'; // no point saying "Logout" to someone who isn't logged in
      logout._Action = () => {
        const wasLoggedIn = this._LoginServices.isLoggedIn && !this._LoginServices.isGuest;

        if (wasLoggedIn) {
          this._LoginServices.logout();
          window.location.assign('/'); // dashboard, with a full reload either way
        } else {
          this._Router.navigate(['/login']); // the "Login" label case
        }
      };
    }

    // A guest has no token: decoding returns null, so fall back to "Guest"
    const payload = this._DecodeToken(localStorage.getItem('access_token') ?? '');
    this._User.set({
      name: payload?.name || 'Welcome',
      role: payload?.role || 'Guest',
      avatarUrl: '',
    });
  }

  _ToggleUserMenu(menu: PopoverAnchorLike): void {
    menu.toggle();
  }

  _SelectMenuItem(item: C_SettingsOption, menu: PopoverAnchorLike): void {
    item._Action();
    menu.hide();
  }

  private _DecodeToken(token: string): any | null {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return null;
    }
  }

  // =====================================================================
  // Hover dropdowns: one open at a time, closes after a short grace period
  // =====================================================================
  _HoverDelay = 250; // ms the mouse may be outside before it closes

  private _OpenAnchor: PopoverAnchorLike | null = null;
  private _CloseTimer: ReturnType<typeof setTimeout> | null = null;

  /** Mouse enters the nav item (or its dropdown) */
  _HoverEnter(anchor: PopoverAnchorLike, e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return; // taps fire hover events too; ignore them
    this._CancelClose();
    if (this._OpenAnchor && this._OpenAnchor !== anchor) this._OpenAnchor.hide();
    this._OpenAnchor = anchor;
    anchor.show();
    this._MarkHoverOpen();
  }

  /** Mouse leaves the nav item (or its dropdown) */
  _HoverLeave(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    this._CancelClose();
    this._CloseTimer = setTimeout(() => this._CloseNow(), this._HoverDelay);
  }

  /** Mouse reached the dropdown in time, so keep it open */
  _CancelClose(): void {
    if (this._CloseTimer) clearTimeout(this._CloseTimer);
    this._CloseTimer = null;
  }

  /** Closes immediately, e.g. when a dropdown link is clicked */
  _CloseNow(): void {
    this._CancelClose();
    this._OpenAnchor?.hide();
    this._OpenAnchor = null;
    this._ClearHoverOpen();
  }

  /** True while a dropdown was opened by mouse; templates bind a class to this to hide the focus ring */
  _HoverOpen = signal(false);

  // Kendo focuses the first dropdown item on open. While a dropdown was opened by mouse,
  // the focus ring is hidden; any key press brings it back for keyboard users.
  private _MarkHoverOpen(): void {
    this._HoverOpen.set(true);
    document.addEventListener('keydown', this._ClearHoverOpen, true);
  }

  private _ClearHoverOpen = (): void => {
    this._HoverOpen.set(false);
    document.removeEventListener('keydown', this._ClearHoverOpen, true);
  };

  _CanOpenPage(path: C_PageRoute): boolean {
    return !this._DropdownSources.has(path._Path) || this._LoginServices.isAdmin;
  }
}
