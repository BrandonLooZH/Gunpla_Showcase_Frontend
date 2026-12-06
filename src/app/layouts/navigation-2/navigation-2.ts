import { Component, OnInit, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { PopoverModule } from '@progress/kendo-angular-tooltip';
import { ICONS } from '../../components/icons';
import { NavigationService } from '../service/navigation.service.ts';

@Component({
  selector: 'app-navigation-2',
  imports: [NgClass, RouterOutlet, RouterLink, RouterLinkActive, PopoverModule],
  templateUrl: './navigation-2.html',
  styleUrl: './navigation-2.css',
})
export class Navigation2 implements OnInit {
  protected _NavLayout = inject(NavigationService);

  // ----- Brand -----
  protected _BrandTitle = 'Gunpla Showcase';
  protected _HomeLink = '/';
  protected _LogoIcon = ICONS.dashboard;
  protected _ChevronIcon = 'k-i-arrow-chevron-down';

  ngOnInit(): void {
    this._NavLayout._InitLayout(Navigation2);
  }
}