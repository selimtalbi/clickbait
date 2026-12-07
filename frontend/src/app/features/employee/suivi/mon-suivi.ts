import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { NiveauRisque, RisquePersonnel, SimulationRecue, SuiviService } from './suivi.service';

const LIBELLES: Record<NiveauRisque, string> = { FAIBLE: 'Risque faible', MOYEN: 'Risque moyen', ELEVE: 'Risque élevé' };

// US41 (historique des simulations) + US42 (score de risque personnel)
@Component({
  selector: 'app-mon-suivi',
  imports: [DatePipe, RouterLink],
  templateUrl: './mon-suivi.html',
  styleUrl: './mon-suivi.css',
})
export class MonSuivi implements OnInit {
  private api = inject(SuiviService);

  risque = signal<RisquePersonnel | null>(null);
  simulations = signal<SimulationRecue[]>([]);
  chargement = signal(true);
  erreur = signal('');

  libelleNiveau = computed(() => {
    const n = this.risque()?.niveau;
    return n ? LIBELLES[n] : 'Pas encore de données';
  });
  piegees = computed(() => this.simulations().filter((s) => s.clique).length);

  ngOnInit() { this.charger(); }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    forkJoin({ risque: this.api.risque(), simulations: this.api.simulations() }).subscribe({
      next: ({ risque, simulations }) => {
        this.risque.set(risque);
        this.simulations.set(simulations);
        this.chargement.set(false);
      },
      error: (e) => {
        this.erreur.set(e.error?.message ?? 'Impossible de charger votre suivi.');
        this.chargement.set(false);
      },
    });
  }

  pourcent(valeur: number | null) {
    return valeur === null ? 'S/O' : `${valeur.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
  }
}
