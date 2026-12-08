import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { Entreprise, EntrepriseService } from './entreprise.service';

function buildPages(page: number, total: number): (number | '…')[] {
  const nums = [...new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total))].sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  nums.forEach((n, i) => {
    if (i && n - nums[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
}

@Component({
  selector: 'app-entreprise-list',
  imports: [RouterLink],
  templateUrl: './entreprise-list.html',
  styleUrl: './entreprise-list.css',
})
export class EntrepriseList implements OnInit {
  private service = inject(EntrepriseService);
  private auth = inject(AuthService);
  private router = inject(Router);

  aConfirmer = signal<Entreprise | null>(null);
  enCours = signal(false);
  erreurAction = signal('');
  // US08 - Suppression définitive
  aSupprimer = signal<Entreprise | null>(null);
  confirmationNom = signal('');
  suppressionEnCours = signal(false);
  erreurSuppression = signal('');

  entreprises = signal<Entreprise[]>([]);
  page = signal(1);
  totalPages = signal(1);
  total = signal(0);
  chargement = signal(true);
  erreur = signal('');
  pages = computed(() => buildPages(this.page(), this.totalPages()));
  nomConfirmationValide = computed(() => {
    const entreprise = this.aSupprimer();
    return !!entreprise &&
      this.confirmationNom().trim() === entreprise.nom;
  });
  ngOnInit() { this.charger(1); }

  charger(p: number) {
    if (p < 1 || p > this.totalPages()) return;
    this.chargement.set(true);
    this.erreur.set('');
    this.service.lister(p).subscribe({
      next: (r) => {
        this.entreprises.set(r.data);
        this.page.set(r.page);
        this.totalPages.set(r.totalPages);
        this.total.set(r.total);
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.chargement.set(false);
        const messages: Record<number, string> = {
          0: 'Le serveur est injoignable. Vérifiez que Docker est lancé.',
          401: 'Votre session a expiré. Reconnectez-vous.',
          403: 'Seul un administrateur peut consulter cette liste.',
        };
        this.erreur.set(e.error?.message ?? messages[e.status] ?? 'Impossible de charger les entreprises.');
      },
    });
  }

  deconnecter() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  aller(p: number | string) { if (typeof p === 'number') this.charger(p); }

  initiales(nom: string) {
    return nom.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  
  demander(e: Entreprise) { this.erreurAction.set(''); this.aConfirmer.set(e); }
  annuler() { if (!this.enCours()) this.aConfirmer.set(null); }

  confirmer() {
    const e = this.aConfirmer();
    if (!e) return;
    const cible = e.statut === 'ACTIVE' ? 'SUSPENDUE' : 'ACTIVE';
    this.enCours.set(true);
    this.erreurAction.set('');
    this.service.changerStatut(e.id, cible).subscribe({
      next: (r) => {
        this.entreprises.update((l) => l.map((x) => (x.id === e.id ? { ...x, statut: r.statut } : x)));
        this.enCours.set(false);
        this.aConfirmer.set(null);
      },
      error: (err: HttpErrorResponse) => {
        this.enCours.set(false);
        this.erreurAction.set(err.error?.message ?? "L'action a échoué. Réessayez.");
      },
    });
  }
// US08 - Open deletion confirmation
demanderSuppression(e: Entreprise) {
  this.erreurSuppression.set('');
  this.confirmationNom.set('');
  this.aSupprimer.set(e);
}

// US08 - Cancel deletion
annulerSuppression() {
  if (!this.suppressionEnCours()) {
    this.aSupprimer.set(null);
    this.confirmationNom.set('');
    this.erreurSuppression.set('');
  }
}

// US08 - Permanently delete company
confirmerSuppression() {
  const entreprise = this.aSupprimer();

  if (!entreprise || !this.nomConfirmationValide()) {
    return;
  }

  this.suppressionEnCours.set(true);
  this.erreurSuppression.set('');

  this.service.supprimer(
    entreprise.id,
    this.confirmationNom()
  ).subscribe({
    next: () => {
      const nouveauTotal = Math.max(0, this.total() - 1);

      const nouvellesPages = Math.max(
        1,
        Math.ceil(nouveauTotal / 10)
      );

      this.total.set(nouveauTotal);
      this.totalPages.set(nouvellesPages);

      this.suppressionEnCours.set(false);
      this.aSupprimer.set(null);
      this.confirmationNom.set('');

      // If the deleted company was the last item on this page,
      // move to the previous page.
      if (this.entreprises().length === 1 && this.page() > 1) {
        this.charger(Math.min(this.page() - 1, nouvellesPages));
      } else {
        this.entreprises.update((liste) =>
          liste.filter((e) => e.id !== entreprise.id)
        );
      }
    },

    error: (err: HttpErrorResponse) => {
      this.suppressionEnCours.set(false);

      this.erreurSuppression.set(
        err.error?.message ??
        'Impossible de supprimer cette entreprise. Réessayez.'
      );
    },
  });
}
}