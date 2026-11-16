import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampagneListee, CampagneService } from './campagne.service';

@Component({
  selector: 'app-campagnes',
  imports: [DatePipe, RouterLink],
  templateUrl: './campagnes.html',
  styleUrl: './campagnes.css',
})
export class Campagnes implements OnInit {
  private service = inject(CampagneService);

  campagnes = signal<CampagneListee[]>([]);
  chargement = signal(true);
  erreur = signal('');

  ngOnInit() {
    this.charger();
  }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.service.lister().subscribe({
      next: (campagnes) => {
        this.campagnes.set(campagnes);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'Impossible de charger les campagnes.');
        this.chargement.set(false);
      },
    });
  }

  libelleStatut(statut: CampagneListee['statut']) {
    return {
      BROUILLON: 'Brouillon',
      PROGRAMMEE: 'Programmée',
      EN_COURS: 'En cours',
      TERMINEE: 'Terminée',
    }[statut];
  }
}
