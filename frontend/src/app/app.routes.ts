import { Routes } from '@angular/router';
import { Login } from './features/auth/pages/login/login';
import { Home } from './features/home/home/home';
import { roleGuard } from './core/guards/role-guard';
import { guestGuard } from './core/guards/guest-guard-guard';

export const routes: Routes = [
  { path: 'login',   component: Login , canActivate: [guestGuard] },
  { path: 'admin', component: Home, canActivate: [roleGuard('ADMIN')], data: { title: 'ADMIN SPACE' } },
  { path: 'admin/entreprises/nouvelle', loadComponent: () => import('./features/entreprises/entreprise-form').then(m => m.EntrepriseForm), canActivate: [roleGuard('ADMIN')],},
  { path: 'manager', component: Home, canActivate: [roleGuard('MANAGER')], data: { title: 'MANAGER SPACE' } },
  { path: 'employe', component: Home, canActivate: [roleGuard('EMPLOYE')], data: { title: 'EMPLOYEE SPACE' } },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
  
];