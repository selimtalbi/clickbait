import { Routes } from '@angular/router';
import { Login } from './features/auth/pages/login/login';
import { Home } from './features/home/home/home';
import { roleGuard } from './core/guards/role-guard';
import { guestGuard } from './core/guards/guest-guard-guard';
import { ManagerLayout } from './shared/layout/manager-layout/manager-layout';
import { Modeles } from './features/manager/modeles/modeles';
import { Resultats } from './features/manager/campagnes/resultats/resultats';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },

  // Admin : /admin redirige vers la liste des entreprises (US05)
  { path: 'admin', pathMatch: 'full', redirectTo: 'admin/entreprises' },
  {
    path: 'admin/entreprises',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/entreprises/entreprise-list').then(m => m.EntrepriseList),
  },
  {
    path: 'admin/entreprises/nouvelle',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/entreprises/entreprise-form').then(m => m.EntrepriseForm),
  },

  {
    path: 'manager',
    component: ManagerLayout,
    canActivate: [roleGuard('MANAGER')],
    children: [
      { path: '', pathMatch: 'full', component: Home, data: { title: 'MANAGER SPACE' } },
      { path: 'modeles', component: Modeles }, // US21
      { path: 'campagnes', pathMatch: 'full', redirectTo: 'campagnes/1/resultats' },
      { path: 'campagnes/:id/resultats', component: Resultats }
    ],
  },
  { path: 'employe', component: Home, canActivate: [roleGuard('EMPLOYE')], data: { title: 'EMPLOYEE SPACE' } },

  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];