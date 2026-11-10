import { Routes } from '@angular/router';
import { Login } from './features/auth/pages/login/login';
import { Home } from './features/home/home/home';
import { roleGuard } from './core/guards/role-guard';
import { guestGuard } from './core/guards/guest-guard-guard';
import { ManagerLayout } from './shared/layout/manager-layout/manager-layout';
import { Modeles } from './features/manager/modeles/modeles';

export const routes: Routes = [
  { path: 'login',   component: Login , canActivate: [guestGuard] },
  { path: 'admin', component: Home, canActivate: [roleGuard('ADMIN')], data: { title: 'ADMIN SPACE' } },
  { path: 'admin/entreprises/nouvelle', loadComponent: () => import('./features/entreprises/entreprise-form').then(m => m.EntrepriseForm), canActivate: [roleGuard('ADMIN')],},

  {
    path: 'manager',
    component: ManagerLayout,
    canActivate: [roleGuard('MANAGER')],
    children: [
      { path: '', pathMatch: 'full', component: Home, data: { title: 'MANAGER SPACE' } },
      { path: 'modeles', component: Modeles }, // US21
    ],
  },
  { path: 'employe', component: Home, canActivate: [roleGuard('EMPLOYE')], data: { title: 'EMPLOYEE SPACE' } },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
  
];