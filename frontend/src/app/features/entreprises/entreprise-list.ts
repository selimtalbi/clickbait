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

  entreprises = signal<Entreprise[]>([]);
  page = signal(1);
  totalPages = signal(1);
  total = signal(0);
  chargement = signal(true);
  erreur = signal('');
  pages = computed(() => buildPages(this.page(), this.totalPages()));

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
}