import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AffectationService, DepartementCompte, Employe } from './affectation.service';

@Component({
  selector: 'app-affectation',
  templateUrl: './affectation.html',
  styleUrl: './affectation.css',
})
export class Affectation implements OnInit {
  private service = inject(AffectationService);

  departements = signal<DepartementCompte[]>([]);
  employes = signal<Employe[]>([]);
  selection = signal<number[]>([]);
  cible = signal<number | null>(null);
  chargement = signal(true);
  erreur = signal('');
  envoi = signal(false);
  message = signal('');
  erreurAction = signal('');

  cibleNom = computed(() => this.departements().find((d) => d.id === this.cible())?.nom ?? '');

  ngOnInit() {
    let restants = 2;
    const fini = () => { if (--restants === 0) this.chargement.set(false); };
    const echec = (e: HttpErrorResponse) => {
      this.erreur.set(e.error?.message ?? 'Impossible de charger les données.');
      this.chargement.set(false);
    };
    this.service.departements().subscribe({ next: (d) => { this.departements.set(d); fini(); }, error: echec });
    this.service.employes().subscribe({ next: (e) => { this.employes.set(e); fini(); }, error: echec });
  }

  choisir(id: number) {
    this.cible.set(id);
    // un employé déjà dans le département cible n'a pas besoin d'être déplacé
    this.selection.update((s) => s.filter((x) => this.employes().find((e) => e.id === x)?.departementId !== id));
    this.message.set('');
    this.erreurAction.set('');
  }

  estCoche(id: number) { return this.selection().includes(id); }

  basculer(id: number) {
    this.selection.update((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  toutSelectionner() {
    this.selection.set(this.employes().filter((e) => e.departementId !== this.cible()).map((e) => e.id));
  }

  vider() { this.selection.set([]); }

  affecter() {
    const cible = this.cible();
    const ids = this.selection();
    if (cible === null || ids.length === 0) return;
    this.envoi.set(true);
    this.erreurAction.set('');
    this.message.set('');

    this.service.affecter(cible, ids).subscribe({
      next: (r) => {
        const nom = this.cibleNom();
        // Critère 3 : compteurs mis à jour tout de suite. Critère 4 : l'ancien département est remplacé.
        this.departements.set(r.departements);
        this.employes.update((l) => l.map((e) => (ids.includes(e.id) ? { ...e, departementId: cible, departementNom: nom } : e)));
        this.selection.set([]);
        this.message.set(`${r.affectes} employé${r.affectes > 1 ? 's' : ''} affecté${r.affectes > 1 ? 's' : ''} à « ${nom} ».`);
        this.envoi.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreurAction.set(e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable.' : 'Une erreur est survenue.'));
        this.envoi.set(false);
      },
    });
  }

  initiales(e: Employe) { return (e.prenom[0] + e.nom[0]).toUpperCase(); }
}