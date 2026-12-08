import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { Activite, ActiviteService } from './activite.service';

type Tri = 'recente' | 'ancienne';

@Component({
  selector: 'app-admin-activite',
  imports: [RouterLink],
  templateUrl: './admin-activite.html',
  styleUrl: './admin-activite.css',
})
export class AdminActivite implements OnInit {
  private service = inject(ActiviteService);
  private auth = inject(AuthService);
  private router = inject(Router);

  data = signal<Activite | null>(null);
  chargement = signal(true);
  erreur = signal('');
  tri = signal<Tri>('recente');

  // Tri par date de dernière activité ; les entreprises sans activité restent en bas
  lignes = computed(() => {
    const d = this.data();
    if (!d) return [];
    const sens = this.tri() === 'recente' ? -1 : 1;
    return [...d.entreprises].sort((a, b) => {
      if (!a.derniereActivite && !b.derniereActivite) return a.nom.localeCompare(b.nom);
      if (!a.derniereActivite) return 1;
      if (!b.derniereActivite) return -1;
      return (new Date(a.derniereActivite).getTime() - new Date(b.derniereActivite).getTime()) * sens;
    });
  });

  ngOnInit() { this.charger(); }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.service.supervision().subscribe({
      next: (d) => { this.data.set(d); this.chargement.set(false); },
      error: (e: HttpErrorResponse) => {
        this.chargement.set(false);
        const messages: Record<number, string> = {
          0: 'Le serveur est injoignable. Vérifiez que Docker est lancé.',
          401: 'Votre session a expiré. Reconnectez-vous.',
          403: 'Seul un administrateur peut consulter cette page.',
        };
        this.erreur.set(e.error?.message ?? messages[e.status] ?? "Impossible de charger l'activité.");
      },
    });
  }

  basculerTri() { this.tri.set(this.tri() === 'recente' ? 'ancienne' : 'recente'); }

  initiales(nom: string) {
    return nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]).join('').toUpperCase();
  }

  date(iso: string | null) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  relative(iso: string | null) {
    if (!iso) return 'Aucune activité';
    const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return "À l'instant";
    if (min < 60) return 'il y a ' + min + ' min';
    const h = Math.floor(min / 60);
    if (h < 24) return 'il y a ' + h + ' h';
    const j = Math.floor(h / 24);
    return 'il y a ' + j + (j > 1 ? ' jours' : ' jour');
  }

  deconnecter() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
