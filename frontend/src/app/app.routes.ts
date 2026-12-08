import { Routes, Route } from '@angular/router';
import { Login } from './features/auth/pages/login/login';
import { roleGuard } from './core/guards/role-guard';
import { guestGuard } from './core/guards/guest-guard-guard';
import { ManagerLayout } from './shared/layout/manager-layout/manager-layout';
import { EmployeeLayout } from './shared/layout/employee-layout/employee-layout';
import { EmployeeDashboard } from './features/employee/employee-dashboard';
import { Modeles } from './features/manager/modeles/modeles';
import { Resultats } from './features/manager/campagnes/resultats/resultats';
import { Campagnes } from './features/manager/campagnes/campagnes';

// Route partagée : Profil + changement de mot de passe (US02, US03).
// Réutilisée dans les deux layouts, qui fournissent déjà le menu et le guard de rôle.
const profilRoute: Route = {
  path: 'profile',
  children: [
    {
      path: '',
      loadComponent: () => import('./shared/pages/profile/profile').then(m => m.ProfilComponent),
    },
    {
      path: 'mot-de-passe',
      loadComponent: () =>
        import('./shared/pages/changer-mot-de-passe/changer-mot-de-passe').then(m => m.ChangerMotDePasseComponent),
    },
  ],
};

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },

  // US25 : page PUBLIQUE, volontairement sans garde. L'employé clique depuis
  // son email sans être connecté. Prévenir Anas avant de toucher cette ligne.
  {
    path: 'verification/:code',
    loadComponent: () => import('./features/verification/verification-page').then(m => m.VerificationPage),
  },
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
    path: 'admin/entreprises/:id/modifier',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/entreprises/entreprise-form').then(m => m.EntrepriseForm),
  },
  {
    path: 'admin/journal',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/journal/journal-list/journal-list').then(m => m.JournalList),
  },
  {
    path: 'admin/stats',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/stats/admin-stats').then(m => m.AdminStats),
  },
  {
    path: 'admin/activite',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./features/activite/admin-activite').then(m => m.AdminActivite),
  },
  {
    path: 'manager',
    component: ManagerLayout,
    canActivate: [roleGuard('MANAGER')],
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./features/manager/dashboard/dashboard').then(m => m.Dashboard) }, // US44
      { path: 'modeles', component: Modeles }, // US21
      { path: 'campagnes/nouvelle', loadComponent: () => import('./features/manager/campagnes/nouvelle-campagne').then(m => m.NouvelleCampagne) }, // US22
      { path: 'campagnes/:id/modifier', loadComponent: () => import('./features/manager/campagnes/nouvelle-campagne').then(m => m.NouvelleCampagne) }, // US26
      { path: 'campagnes/evolution', loadComponent: () => import('./features/manager/campagnes/evolution').then(m => m.Evolution) }, // US34
      { path: 'campagnes', component: Campagnes }, // US23
      { path: 'campagnes/:id/resultats', component: Resultats },
      { path: 'rapports', loadComponent: () => import('./features/manager/rapports/rapports').then(m => m.Rapports) },
      { path: 'departements', loadComponent: () => import('./features/manager/departements/departements').then(m => m.Departements) },
      { path: 'affectation', loadComponent: () => import('./features/manager/affectation/affectation').then(m => m.Affectation) },
      { path: 'employes', loadComponent: () => import('./features/manager/employes/employes').then(m => m.Employes) },
      { path: 'managers', loadComponent: () => import('./features/manager/managers/managers').then(m => m.Managers) },
      { path: 'completion', loadComponent: () => import('./features/manager/completion/completion').then(m => m.Completion) },

      profilRoute, // /manager/profile et /manager/profile/mot-de-passe
    ],
  },
  {
    path: 'employe',
    component: EmployeeLayout,
    canActivate: [roleGuard('EMPLOYE')],
    children: [
      { path: '', pathMatch: 'full', component: EmployeeDashboard },
      { path: 'formations', loadComponent: () => import('./features/formation/courses/courses').then(m => m.Courses) },
      { path: 'formations/:id', loadComponent: () => import('./features/formation/course-detail/course-detail').then(m => m.CourseDetail) },
      { path: 'formations/:id/quiz', loadComponent: () => import('./features/formation/quiz/quiz').then(m => m.Quiz) },
      { path: 'resultats', loadComponent: () => import('./features/formation/mes-resultats/mes-resultats').then(m => m.MesResultats) },
      { path: 'resultats/:id', loadComponent: () => import('./features/formation/quiz-result/quiz-result').then(m => m.QuizResult) },
      { path: 'suivi', loadComponent: () => import('./features/employee/suivi/mon-suivi').then(m => m.MonSuivi) },
      profilRoute, // /employe/profile et /employe/profile/mot-de-passe
    ],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
