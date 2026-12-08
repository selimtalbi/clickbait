import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

interface RailItem {
  label: string;
  icon: string; // nom d'icône Material Symbols
  route?: string; // sans route = page pas encore construite (item grisé)
}

// Cadre commun de TOUTES les pages de l'espace Manager (barre latérale + contenu).
// Quand une page est construite, il suffit d'ajouter sa `route` ci-dessous.
@Component({
  selector: 'app-manager-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './manager-layout.html',
  styleUrl: './manager-layout.css',
  host: { '(document:keydown.escape)': 'fermer()' },
})
export class ManagerLayout {
  private auth = inject(AuthService);
  private router = inject(Router);

  items: RailItem[] = [
    { label: 'Tableau de bord', icon: 'home', route: '/manager' },
    { label: 'Campagnes', icon: 'send', route: '/manager/campagnes' },
    { label: 'Modèles', icon: 'mail', route: '/manager/modeles' },
    { label: 'Départements', icon: 'apartment', route: '/manager/departements' },
    { label: 'Affectation', icon: 'group_add', route: '/manager/affectation' },
    { label: 'Employés', icon: 'group', route: '/manager/employes' },
    { label: 'Managers', icon: 'admin_panel_settings', route: '/manager/managers' },
    { label: 'Rapports', icon: 'bar_chart', route: '/manager/rapports' },
    { label: 'Profile', icon: 'manage_accounts', route: '/manager/profile' },
    { label: 'Formations', icon: 'school', route: '/manager/completion' }
  ];

  // Mobile et tablette : la barre latérale devient un tiroir ouvert par le bouton ☰
  ouvert = signal(false);

  basculer() {
    this.ouvert.update((v) => !v);
  }

  fermer() {
    this.ouvert.set(false);
  }

  // un clic sur un lien ou sur « Se déconnecter » referme le tiroir
  surClic(event: Event) {
    if ((event.target as HTMLElement).closest('a, button')) this.fermer();
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
