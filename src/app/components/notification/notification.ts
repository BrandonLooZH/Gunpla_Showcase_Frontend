import { Component, computed, inject } from '@angular/core';
import {
  NotificationService,
  Notification,
  NotificationPosition,
} from './Service/notification.service';
import { ICONS } from '../icons';

@Component({
  selector: 'app-notification',
  imports: [],
  templateUrl: './notification.html',
  styleUrl: './notification.css',
})
export class NotificationComponent {
  _NotificationService = inject(NotificationService);
  protected readonly _Icons = ICONS;

  _Positions: NotificationPosition[] = [
    'top-right',
    'top-center',
    'top-left',
    'bottom-right',
    'bottom-center',
    'bottom-left',
    'right-center',
    'left-center',
  ];

  // group notifications by position, once per notifications() change
  _GroupedByPosition = computed<Record<NotificationPosition, Notification[]>>(() => {
    const all = this._NotificationService.notifications();
    const grouped = {} as Record<NotificationPosition, Notification[]>;
    for (const position of this._Positions) {
      grouped[position] = all.filter((n) => n.position === position);
    }
    return grouped;
  });

  getIcon(type: string): string {
    switch (type) {
      case 'success':
        return this._Icons.check;
      case 'error':
        return this._Icons.xCircle;
      case 'warning':
        return this._Icons.warningTriangle;
      case 'info':
        return this._Icons.infoCircle;
      default:
        return this._Icons.infoCircle;
    }
  }

  remove(id: number) {
    this._NotificationService.remove(id);
  }
}
