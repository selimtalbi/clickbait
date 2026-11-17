import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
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
      !this.envoi(),
  );

  ngOnInit() {
    forkJoin({
      modeles: this.modeleService.list(),
      departements: this.departementService.list(),
    }).subscribe({
      next: ({ modeles, departements }) => {
        this.modeles.set(modeles);
        this.departements.set(departements);
        // Pré-sélection : le modèle choisi avec « Utiliser » dans la page Modèles
        const choisi = this.modeleService.selection();
        if (choisi && modeles.some((m) => m.id === choisi.id)) {
          this.modeleId.set(choisi.id);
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

    this.campagneService
      .creer({
        nom: this.nom().trim(),
        modeleEmailId: modeleId,
        departementIds: this.departementIds(),
      })
      .subscribe({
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
