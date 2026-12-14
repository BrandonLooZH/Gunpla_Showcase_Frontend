import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { NotificationService } from '../components/notification/Service/notification.service';

let slowCount = 0;
let toastId: number | null = null;

export const slowServerInterceptor: HttpInterceptorFn = (req, next) => {
  // photo uploads are slow anyway, so don't blame the server
  if (req.body instanceof FormData) return next(req);

  const notifications = inject(NotificationService);
  let slow = false;

  const timer = setTimeout(() => {
    slow = true;
    if (slowCount++ === 0) {
      toastId = notifications.info(
        'This can take up to a minute on the first visit.',
        'Waking up the server',
        0,
        'top-center',
      );
    }
  }, 3000);

  return next(req).pipe(
    finalize(() => {
      clearTimeout(timer);
      if (slow && --slowCount === 0 && toastId !== null) {
        notifications.remove(toastId);
        toastId = null;
      }
    }),
  );
};