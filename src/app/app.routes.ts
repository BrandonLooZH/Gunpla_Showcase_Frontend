import { Routes } from '@angular/router';
import { ICONS } from './components/icons';
import {
  authGuard,
  userGuard,
  adminGuard,
} from './components/login/service/login-services.services';
import { Navigation2 } from './layouts/navigation-2/navigation-2';
import { Login } from './components/login/login';
import { LoginServices } from './components/login/service/login-services.services';
import { Dashboard } from './pages/dashboard/dashboard';
import { Grades } from './pages/grades/grades';
import { Series } from './pages/series/series';
import { Gunpla } from './pages/gunpla/gunpla';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Navigation2,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: Dashboard, data: { title: 'Dashboard', canShow: false } },
      // add more pages here, each with its own unique path
      {
        path: 'grades',
        component: Grades,
        canActivate: [adminGuard],
        data: { title: 'Grades', dropdownSource: 'grades' },
      },
      {
        path: 'series',
        component: Series,
        canActivate: [adminGuard],
        data: { title: 'Series', dropdownSource: 'series' },
      },
      { path: 'gunpla', component: Gunpla, data: { title: 'Gunpla' } },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
