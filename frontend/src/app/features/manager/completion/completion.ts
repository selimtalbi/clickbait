import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Departement, DepartementService } from '../departements/departement.service';
import { CompletionService, DetailNonTermines, ResumeCompletion } from './completion.service';

// US43 : taux de complétion des formations par cours, filtre par département, liste des retardataires.
@Component({
  selector: 'app-completion',
  imports: [RouterLink],
  templateUrl: './completion.html',
  styleUrl: './completion.css',
})
export class Completion implements OnInit {
  private api = inject(CompletionService);
  private departementsApi = inject(DepartementService);

  departements = signal<Departement[]>([]);
  departementId = signal<number | null>(null);
  resume = signal<ResumeCompletion | null>(null);
  chargement = signal(true);
  erreur = signal('');

  ouvert = signal<number | null>(null); // cours dont la liste est affichée
  detail = signal<DetailNonTermines | null>(null);
  detailChargement = signal(false);
  detailErreur = signal('');

  private sequence = 0; // ignore les réponses d'une requête devenue obsolète (changement rapide de filtre)

  ngOnInit() {
    this.departementsApi.list().subscribe({ next: (d) => this.departements.set(d), error: () => this.departements.set([]) });
    this.charger();
  }

  charger() {
    const seq = ++this.sequence;
    this.chargement.set(true);
    this.erreur.set('');
    this.fermer();
    this.api.resume(this.departementId()).subscribe({
      next: (r) => {
        if (seq !== this.sequence) return;
        this.resume.set(r);
        this.chargement.set(false);
      },
      error: (e) => {
        if (seq !== this.sequence) return;
        this.erreur.set(e.error?.message ?? 'Impossible de charger le suivi des formations.');
        this.chargement.set(false);
      },
    });
  }

  filtrer(valeur: string) {
    this.departementId.set(valeur === '' ? null : Number(valeur));
    this.charger();
  }

  basculer(coursId: number) {
    if (this.ouvert() === coursId) return this.fermer();
    this.ouvert.set(coursId);
    this.detail.set(null);
    this.detailErreur.set('');
    this.detailChargement.set(true);
    this.api.nonTermines(coursId, this.departementId()).subscribe({
      next: (d) => {
        if (this.ouvert() !== coursId) return;
        this.detail.set(d);
        this.detailChargement.set(false);
      },
      error: (e) => {
        if (this.ouvert() !== coursId) return;
        this.detailErreur.set(e.error?.message ?? 'Impossible de charger la liste.');
        this.detailChargement.set(false);
      },
    });
  }

  fermer() {
    this.ouvert.set(null);
    this.detail.set(null);
    this.detailChargement.set(false);
    this.detailErreur.set('');
  }

  pourcent(valeur: number | null) {
    return valeur === null ? 'S/O' : `${valeur.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
  }
}
