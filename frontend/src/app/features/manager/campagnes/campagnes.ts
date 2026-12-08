import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampagneListee, CampagneService, ResultatLancement } from './campagne.service';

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
  generationRapport = signal(false);
  erreurRapport = signal('');

  telechargerRapport() {
    if (this.generationRapport()) return;
    this.generationRapport.set(true);
    this.erreurRapport.set('');
    this.service.telechargerRapport().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const lien = document.createElement('a');
        const jour = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        lien.href = url;
        lien.download = `rapport-clickbait-${jour}.pdf`;
        lien.click();
        URL.revokeObjectURL(url);
        this.generationRapport.set(false);
      },
      error: () => {
        this.erreurRapport.set('Impossible de générer le rapport. Réessayez.');
        this.generationRapport.set(false);
      },
    });
  }

  
  // US24 : lancement
  aLancer = signal<CampagneListee | null>(null); // la campagne dont la fenêtre est ouverte
  apercuPret = signal(false); // le nombre de destinataires est-il arrivé ?
  nombreDestinataires = signal(0);
  envoi = signal(false); // envoi en cours
  erreurLancement = signal('');
  resultat = signal<ResultatLancement | null>(null);

  // US27 : suppression confirmée
  aSupprimer = signal<CampagneListee | null>(null);
  suppression = signal(false);
  erreurSuppression = signal('');
  succesSuppression = signal('');

  // US34 : cl?ture manuelle des campagnes en cours.
  aTerminer = signal<CampagneListee | null>(null);
  terminaison = signal(false);
  erreurTerminaison = signal('');

  demanderTerminaison(campagne: CampagneListee) { this.aTerminer.set(campagne); this.erreurTerminaison.set(''); }
  annulerTerminaison() { if (!this.terminaison()) this.aTerminer.set(null); }
  confirmerTerminaison() {
    const campagne = this.aTerminer();
    if (!campagne || this.terminaison()) return;
    this.terminaison.set(true); this.erreurTerminaison.set('');
    this.service.terminer(campagne.id).subscribe({
      next: () => { this.aTerminer.set(null); this.terminaison.set(false); this.charger(); },
      error: (err) => { this.erreurTerminaison.set(err.error?.message ?? 'Impossible de terminer la campagne.'); this.terminaison.set(false); },
    });
  }

  // US28 : programmation et annulation d'une programmation.
  aProgrammer = signal<CampagneListee | null>(null);
  aAnnulerProgrammation = signal<CampagneListee | null>(null);
  dateProgrammation = signal('');
  minimumProgrammation = signal('');
  programmation = signal(false);
  erreurProgrammation = signal('');
  succesProgrammation = signal('');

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

    // Clic sur « Lancer » : on ouvre la fenêtre et on demande le nombre de destinataires.
  demanderLancement(campagne: CampagneListee) {
    this.aLancer.set(campagne);
    this.apercuPret.set(false);
    this.erreurLancement.set('');
    this.resultat.set(null);
    this.service.apercuLancement(campagne.id).subscribe({
      next: (apercu) => {
        this.nombreDestinataires.set(apercu.nombreDestinataires);
        this.apercuPret.set(true);
      },
      error: (err) => {
        this.erreurLancement.set(err.error?.message ?? 'Impossible de calculer le nombre de destinataires.');
      },
    });
  }

  annuler() {
    if (this.envoi()) return; // on ne ferme pas pendant l'envoi
    this.aLancer.set(null);
  }

  demanderSuppression(campagne: CampagneListee) {
    this.aSupprimer.set(campagne);
    this.erreurSuppression.set('');
    this.succesSuppression.set('');
  }

  annulerSuppression() {
    if (this.suppression()) return;
    this.aSupprimer.set(null);
  }

  confirmerSuppression() {
    const campagne = this.aSupprimer();
    if (!campagne || this.suppression()) return;

    this.suppression.set(true);
    this.erreurSuppression.set('');
    this.service.supprimer(campagne.id).subscribe({
      next: () => {
        this.aSupprimer.set(null);
        this.suppression.set(false);
        this.succesSuppression.set(`Campagne « ${campagne.nom} » supprimée.`);
        this.charger(); // la carte et ses statistiques disparaissent de la liste
      },
      error: (err) => {
        if (err.status === 404) {
          this.aSupprimer.set(null);
          this.suppression.set(false);
          this.succesSuppression.set('La campagne a déjà été supprimée. La liste a été actualisée.');
          this.charger();
          return;
        }
        this.erreurSuppression.set(err.error?.message ?? 'La suppression a échoué. Réessayez.');
        this.suppression.set(false);
      },
    });
  }

  demanderProgrammation(campagne: CampagneListee) {
    this.aProgrammer.set(campagne);
    this.dateProgrammation.set('');
    this.minimumProgrammation.set(this.enDateLocale(new Date()));
    this.erreurProgrammation.set('');
    this.succesProgrammation.set('');
  }

  fermerProgrammation() {
    if (!this.programmation()) this.aProgrammer.set(null);
  }

  changerDateProgrammation(event: Event) {
    this.dateProgrammation.set((event.target as HTMLInputElement).value);
  }

  confirmerProgrammation() {
    const campagne = this.aProgrammer();
    const valeur = this.dateProgrammation();
    const date = new Date(valeur);
    if (!campagne || this.programmation()) return;
    if (!valeur || Number.isNaN(date.getTime()) || date <= new Date()) {
      this.erreurProgrammation.set("La date doit être postérieure à l'heure actuelle.");
      return;
    }

    this.programmation.set(true);
    this.erreurProgrammation.set('');
    this.service.programmer(campagne.id, date.toISOString()).subscribe({
      next: () => {
        this.aProgrammer.set(null);
        this.programmation.set(false);
        this.succesProgrammation.set(`Campagne « ${campagne.nom} » programmée.`);
        this.charger();
      },
      error: (err) => {
        this.erreurProgrammation.set(err.error?.message ?? 'La programmation a échoué. Réessayez.');
        this.programmation.set(false);
      },
    });
  }

  demanderAnnulationProgrammation(campagne: CampagneListee) {
    this.aAnnulerProgrammation.set(campagne);
    this.erreurProgrammation.set('');
  }

  fermerAnnulationProgrammation() {
    if (!this.programmation()) this.aAnnulerProgrammation.set(null);
  }

  confirmerAnnulationProgrammation() {
    const campagne = this.aAnnulerProgrammation();
    if (!campagne || this.programmation()) return;
    this.programmation.set(true);
    this.service.annulerProgrammation(campagne.id).subscribe({
      next: () => {
        this.aAnnulerProgrammation.set(null);
        this.programmation.set(false);
        this.succesProgrammation.set(`Programmation de « ${campagne.nom} » annulée.`);
        this.charger();
      },
      error: (err) => {
        this.erreurProgrammation.set(err.error?.message ?? "L'annulation a échoué. Réessayez.");
        this.programmation.set(false);
      },
    });
  }

  private enDateLocale(date: Date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }

  // Clic sur « Lancer » dans la fenêtre : l'envoi part pour de bon.
  confirmerLancement() {
    const campagne = this.aLancer();
    if (!campagne || this.envoi()) return;

    this.envoi.set(true);
    this.erreurLancement.set('');
    this.service.lancer(campagne.id).subscribe({
      next: (resultat) => {
        this.resultat.set(resultat);
        this.aLancer.set(null);
        this.envoi.set(false);
        this.charger(); // la liste se rafraîchit : le statut devient « En cours »
      },
      error: (err) => {
        this.erreurLancement.set(err.error?.message ?? 'Le lancement a échoué.');
        this.envoi.set(false);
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
