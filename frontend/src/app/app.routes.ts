import { Routes } from '@angular/router';
import { Login } from './features/auth/pages/login/login';
import { Home } from './features/home/home/home';
import { roleGuard } from './core/guards/role-guard';
import { guestGuard } from './core/guards/guest-guard-guard';

export const routes: Routes = [
  { path: 'login',   component: Login , canActivate: [guestGuard] },
    // TEMPORARY: Home is a placeholder landing page per role.
    // Replace `component: Home` with your real page when you build the first page of a space.
  { path: 'admin',   component: Home, canActivate: [roleGuard('ADMIN')],   data: { title: 'ADMIN SPACE' } },
  { path: 'manager', component: Home, canActivate: [roleGuard('MANAGER')], data: { title: 'MANAGER SPACE' } },
  { path: 'employe', component: Home, canActivate: [roleGuard('EMPLOYE')], data: { title: 'EMPLOYEE SPACE' } },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];