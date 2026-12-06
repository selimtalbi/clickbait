import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { Modele, ModeleService } from '../modeles/modele.service';
import { Departement, DepartementService } from '../departements/departement.service';
import { CampagneService } from './campagne.service';

@Component({
  selector: 'app-nouvelle-campagne',
  imports: [RouterLink],
  templateUrl: './nouvelle-campagne.html',
  styleUrl: './nouvelle-campagne.css',
})
export class NouvelleCampagne implements OnInit {
  private modeleService = inject(ModeleService);
  private departementService = inject(DepartementService);
  private campagneService = inject(CampagneService);
  private route = inject(ActivatedRoute);

  // Depuis « Utiliser » dans les Modèles, le retour doit revenir aux Modèles.
  // Depuis la liste des campagnes, il reste naturellement sur cette liste.
  retourVersModeles = this.route.snapshot.queryParamMap.get('source') === 'modeles';

  // US26 : la même page sert à modifier une campagne (adresse /campagnes/:id/modifier).
  campagneId = Number(this.route.snapshot.paramMap.get('id')) || null;
  modeEdition = this.campagneId !== null;
  lectureSeule = signal(false); // vrai quand la campagne est déjà lancée
  statutCampagne = signal<string>('BROUILLON');
  ciblesReelles = signal<number | null>(null); // nombre réel de destinataires d'une campagne lancée

  // Listes venant de l'API
  modeles = signal<Modele[]>([]);
  departements = signal<Departement[]>([]);
  chargement = signal(true);
  erreurListes = signal('');

  // Ce que le Manager remplit
  nom = signal('');
  modeleId = signal<number | null>(null);
  departementIds = signal<number[]>([]);

  // Envoi
  envoi = signal(false);
  erreur = signal('');
  succes = signal('');

  // Valeurs calculées : elles se mettent à jour toutes seules quand un signal change
  modeleChoisi = computed(() => this.modeles().find((m) => m.id === this.modeleId()) ?? null);
  departementsChoisis = computed(() =>
    this.departements().filter((d) => this.departementIds().includes(d.id)),
  );
  // Critère 2 : exact, car un employé n'appartient qu'à un seul département
  totalDestinataires = computed(() =>
    this.departementsChoisis().reduce((somme, d) => somme + d.nombreEmployes, 0),
  );
  peutCreer = computed(
    () =>
      this.nom().trim() !== '' &&
      this.modeleId() !== null &&
      this.totalDestinataires() > 0 &&
      !this.lectureSeule() &&
      !this.envoi(),
  );

  // Textes qui changent entre « Nouvelle », « Modifier » et « lecture seule »
  titre = computed(() =>
    !this.modeEdition
      ? 'Nouvelle campagne'
      : this.lectureSeule()
        ? 'Paramètres de la campagne'
        : 'Modifier la campagne',
  );
  sousTitre = computed(() => {
    if (!this.modeEdition) {
      return "Choisissez un modèle d'email et les départements à entraîner. Rien n'est envoyé ici : la campagne est créée en brouillon.";
    }
    return this.lectureSeule()
      ? 'Cette campagne est déjà lancée : ses paramètres ne peuvent plus être modifiés.'
      : "Ajustez le nom, le modèle ou les départements. Rien n'est envoyé ici : vous enregistrez seulement les modifications.";
  });
  statutLibelle = computed(() => {
    const libelles: Record<string, string> = {
      BROUILLON: 'Brouillon',
      PROGRAMMEE: 'Programmée',
      EN_COURS: 'En cours',
      TERMINEE: 'Terminée',
    };
    return libelles[this.statutCampagne()] ?? this.statutCampagne();
  });
  // Campagne lancée : on montre le vrai nombre de destinataires, pas celui d'aujourd'hui
  totalAffiche = computed(() => {
    const reel = this.ciblesReelles();
    return this.lectureSeule() && reel !== null ? reel : this.totalDestinataires();
  });

  ngOnInit() {
    forkJoin({
      modeles: this.modeleService.list(),
      departements: this.departementService.list(),
      // US26 : en modification, on charge aussi la campagne pour pré-remplir le formulaire
      campagne: this.campagneId !== null ? this.campagneService.obtenir(this.campagneId) : of(null),
    }).subscribe({
      next: ({ modeles, departements, campagne }) => {
        this.modeles.set(modeles);
        this.departements.set(departements);
        if (campagne) {
          this.nom.set(campagne.nom);
          this.modeleId.set(campagne.modeleEmailId);
          this.departementIds.set(campagne.departementIds);
          this.statutCampagne.set(campagne.statut);
          this.ciblesReelles.set(campagne.nombreCibles);
          this.lectureSeule.set(!campagne.modifiable);
        } else {
          // Pré-sélection : le modèle choisi avec « Utiliser » dans la page Modèles
          const choisi = this.modeleService.selection();
          if (choisi && modeles.some((m) => m.id === choisi.id)) {
            this.modeleId.set(choisi.id);
          }
        }
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreurListes.set(err.error?.message ?? 'Impossible de charger les données.');
        this.chargement.set(false);
      },
    });
  }

  changerNom(event: Event) {
    this.nom.set((event.target as HTMLInputElement).value);
  }

  basculerDepartement(id: number) {
    this.departementIds.update((liste) =>
      liste.includes(id) ? liste.filter((x) => x !== id) : [...liste, id],
    );
  }

  creer() {
    const modeleId = this.modeleId();
    if (!this.peutCreer() || modeleId === null) return;

    this.envoi.set(true);
    this.erreur.set('');
    this.succes.set('');

    const corps = {
      nom: this.nom().trim(),
      modeleEmailId: modeleId,
      departementIds: this.departementIds(),
    };

    // US26 : modification d'une campagne existante (la page reste ouverte avec ses valeurs)
    if (this.campagneId !== null) {
      const id = this.campagneId;
      this.campagneService.modifier(id, corps).subscribe({
        next: (c) => {
          const n = c.nombreCibles;
          this.succes.set(
            `Campagne « ${c.nom} » modifiée : ${n} employé${n > 1 ? 's' : ''} ciblé${n > 1 ? 's' : ''}.`,
          );
          this.envoi.set(false);
        },
        error: (err) => {
          this.erreur.set(err.error?.message ?? 'La modification a échoué. Réessayez.');
          this.envoi.set(false);
          // 409 : la campagne a été lancée entre-temps, on verrouille le formulaire
          if (err.status === 409) {
            this.campagneService.obtenir(id).subscribe((c) => {
              this.statutCampagne.set(c.statut);
              this.ciblesReelles.set(c.nombreCibles);
              this.lectureSeule.set(!c.modifiable);
            });
          }
        },
      });
      return;
    }

    this.campagneService.creer(corps).subscribe({
      next: (c) => {
        const n = c.nombreCibles;
        this.succes.set(
          `Campagne « ${c.nom} » créée en brouillon : ${n} employé${n > 1 ? 's' : ''} ciblé${n > 1 ? 's' : ''}.`,
        );
        // On vide le formulaire
        this.nom.set('');
        this.modeleId.set(null);
        this.departementIds.set([]);
        this.modeleService.selection.set(null);
        this.envoi.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'La création a échoué. Réessayez.');
        this.envoi.set(false);
      },
    });
  }
}
