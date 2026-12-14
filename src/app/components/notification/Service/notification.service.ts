import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';
export type NotificationPosition =
  | 'top-right'
  | 'top-center'
  | 'top-left'
  | 'bottom-right'
  | 'bottom-center'
  | 'bottom-left'
  | 'right-center'
  | 'left-center';

export interface Notification {
  id: number;
  type: NotificationType;
  message: string;
  title?: string;
  duration: number;
  position: NotificationPosition;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  notifications = signal<Notification[]>([]);
  private nextId = 0;

  private add(
    type: NotificationType,
    message: string,
    title?: string,
    duration: number = 3,
    position: NotificationPosition = 'top-right',
  ): number {
    const id = this.nextId++;
    this.notifications.update((n) => [...n, { id, type, message, title, duration, position }]);

    if (duration > 0) {
      setTimeout(() => this.remove(id), duration * 1000);
    }
    return id;
  }

  remove(id: number) {
    this.notifications.update((n) => n.filter((x) => x.id !== id));
  }

  success(message: string, title?: string, duration?: number, position?: NotificationPosition) {
    this.add('success', message, title, duration, position);
  }

  error(message: string, title?: string, duration?: number, position?: NotificationPosition) {
    this.add('error', message, title, duration, position);
  }

  warning(message: string, title?: string, duration?: number, position?: NotificationPosition) {
    this.add('warning', message, title, duration, position);
  }

  info(message: string, title?: string, duration?: number, position?: NotificationPosition) {
    return this.add('info', message, title, duration, position);
  }
}
