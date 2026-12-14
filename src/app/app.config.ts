import { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideZoneChangeDetection } from '@angular/core';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { routes } from './app.routes';
import { ICON_SETTINGS } from '@progress/kendo-angular-icons';
import { authInterceptor } from './components/login/service/login-services.services';
import { slowServerInterceptor } from './interceptor/slow-server.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideAnimationsAsync(),
    { provide: ICON_SETTINGS, useValue: { type: 'font' } },
    provideHttpClient(withInterceptors([authInterceptor, slowServerInterceptor])),
  ],
};
