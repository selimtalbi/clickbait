import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { StatsGlobales, StatsService } from './stats.service';

@Component({
  selector: 'app-admin-stats',
  imports: [RouterLink],
  templateUrl: './admin-stats.html',
  styleUrl: './admin-stats.css',
})
export class AdminStats implements OnInit {
  private service = inject(StatsService);
  private auth = inject(AuthService);
  private router = inject(Router);

  stats = signal<StatsGlobales | null>(null);
  chargement = signal(true);
  erreur = signal('');

  ngOnInit() { this.charger(); }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.service.globales().subscribe({
      next: (s) => { this.stats.set(s); this.chargement.set(false); },
      error: (e: HttpErrorResponse) => {
        this.chargement.set(false);
        const messages: Record<number, string> = {
          0: 'Le serveur est injoignable. Vérifiez que Docker est lancé.',
          401: 'Votre session a expiré. Reconnectez-vous.',
          403: 'Seul un administrateur peut consulter ces statistiques.',
        };
        this.erreur.set(e.error?.message ?? messages[e.status] ?? 'Impossible de charger les statistiques.');
      },
    });
  }

  nb(n: number) { return n.toLocaleString('fr-FR'); }

  taux(t: number | null) {
    return t === null ? 'S/O' : t.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
  }

  deconnecter() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}