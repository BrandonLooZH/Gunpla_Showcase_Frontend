import { Routes } from '@angular/router';
import { ICONS } from './components/icons';
import { authGuard, userGuard } from './components/login/service/login-services.services';
import { Login } from './components/login/login';

export const routes: Routes = [
  // { path: '', redirectTo: 'login', pathMatch: 'full' },
  // { path: 'login', component: Login },
];
