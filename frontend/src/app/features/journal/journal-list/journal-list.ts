import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';
import { FiltresJournal, LogEntry, JournalService } from '../journal.service';

type Ton = 'ok' | 'warn' | 'bad' | 'info';
type Vue = 'tout' | 'connexions';

const ACTIONS: Record<string, { label: string; icon: string; ton: Ton }> = {
  CONNEXION: { label: 'Connexion', icon: 'login', ton: 'ok' },
  CONNEXION_ECHEC: { label: 'Connexion échouée', icon: 'gpp_bad', ton: 'bad' },
  CAMPAGNE_CREEE: { label: 'Campagne créée', icon: 'campaign', ton: 'info' },
  CAMPAGNE_LANCEE: { label: 'Campagne lancée', icon: 'rocket_launch', ton: 'info' },
  LIEN_CLIQUE: { label: 'Lien cliqué', icon: 'ads_click', ton: 'warn' },
  EMPLOYE_CREE: { label: 'Employé créé', icon: 'person_add', ton: 'info' },
  DEPARTEMENT_CREE: { label: 'Département créé', icon: 'account_tree', ton: 'info' },
  DEPARTEMENT_AFFECTATION: { label: 'Affectation département', icon: 'group_add', ton: 'info' },
  ENTREPRISE_CREEE: { label: 'Entreprise créée', icon: 'add_business', ton: 'info' },
  ENTREPRISE_MODIFIEE: { label: 'Entreprise modifiée', icon: 'edit', ton: 'info' },
  ENTREPRISE_SUSPENDUE: { label: 'Entreprise suspendue', icon: 'block', ton: 'warn' },
  ENTREPRISE_REACTIVEE: { label: 'Entreprise réactivée', icon: 'check_circle', ton: 'ok' },
};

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
  selector: 'app-journal-list',
  imports: [RouterLink],
  templateUrl: './journal-list.html',
  styleUrl: './journal-list.css',
})
export class JournalList implements OnInit {
  private service = inject(JournalService);
  private auth = inject(AuthService);
  private router = inject(Router);

  logs = signal<LogEntry[]>([]);
  page = signal(1);
  totalPages = signal(1);
  total = signal(0);
  chargement = signal(true);
  erreur = signal('');
  pages = computed(() => buildPages(this.page(), this.totalPages()));

  // US51 : vue « Tous les événements » ou « Connexions »
  vue = signal<Vue>('tout');

  // Champs en cours de saisie (brouillon)
  q = signal('');
  dateDebut = signal('');
  dateFin = signal('');
  utilisateur = signal('');
  filtreErreur = signal('');

  // Filtres réellement appliqués (envoyés au serveur)
  appliques = signal<FiltresJournal>({});
  filtresActifs = computed(() => {
    const a = this.appliques();
    return !!(a.q || a.dateDebut || a.dateFin || a.utilisateur);
  });

  ngOnInit() { this.charger(1); }

  charger(p: number) {
    if (p < 1 || (p > this.totalPages() && p !== 1)) return;
    this.chargement.set(true);
    this.erreur.set('');
    const filtres: FiltresJournal = { ...this.appliques(), type: this.vue() === 'connexions' ? 'connexions' : '' };
    this.service.lister(p, filtres).subscribe({
      next: (r) => {
        this.logs.set(r.data);
        this.page.set(r.page);
        this.totalPages.set(r.totalPages);
        this.total.set(r.total);
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreur.set(e.error?.message ?? 'Impossible de charger le journal.');
        this.chargement.set(false);
      },
    });
  }

  aller(p: number | string) { if (typeof p === 'number') this.charger(p); }

  // US50 : applique les critères saisis (combinables)
  appliquer(ev?: Event) {
    ev?.preventDefault();
    this.filtreErreur.set('');
    if (this.dateDebut() && this.dateFin() && this.dateDebut() > this.dateFin()) {
      this.filtreErreur.set('La date de début doit précéder la date de fin.');
      return;
    }
    this.appliques.set({
      q: this.q().trim(),
      dateDebut: this.dateDebut(),
      dateFin: this.dateFin(),
      utilisateur: this.utilisateur().trim(),
    });
    this.charger(1);
  }

  reinitialiser() {
    this.q.set(''); this.dateDebut.set(''); this.dateFin.set(''); this.utilisateur.set('');
    this.filtreErreur.set('');
    this.appliques.set({});
    this.charger(1);
  }

  changerVue(v: Vue) {
    if (v === this.vue()) return;
    this.vue.set(v);
    this.filtreErreur.set('');
    this.utilisateur.set('');
    this.appliques.update((a) => ({ ...a, utilisateur: '' }));
    this.charger(1);
  }

  val(e: Event) { return (e.target as HTMLInputElement).value; }

  deconnecter() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }

  info(action: string) {
    return ACTIONS[action] ?? { label: action, icon: 'info', ton: 'info' as Ton };
  }

  initiale(email: string | null) { return email ? email[0].toUpperCase() : '?'; }

  jour(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  heure(iso: string) {
    return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
}