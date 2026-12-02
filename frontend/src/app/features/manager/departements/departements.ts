import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Departement, DepartementService } from './departement.service';

@Component({
  selector: 'app-departements',
  imports: [ReactiveFormsModule],
  templateUrl: './departements.html',
  styleUrl: './departements.css',
})
export class Departements implements OnInit {
  private service = inject(DepartementService);
  private dlgModif = viewChild.required<ElementRef<HTMLDialogElement>>('dlgModif');
  private dlgSuppr = viewChild.required<ElementRef<HTMLDialogElement>>('dlgSuppr');

  nom = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)],
  });

  departements = signal<Departement[]>([]);
  chargement = signal(true);
  erreur = signal('');
  envoi = signal(false);
  erreurForm = signal('');
  cree = signal<Departement | null>(null);

  // US12 : modification
  aModifier = signal<Departement | null>(null);
  nomModif = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)],
  });
  envoiModif = signal(false);
  erreurModif = signal('');

  // US13 : suppression
  aSupprimer = signal<Departement | null>(null);
  erreurSuppr = signal('');
  envoiSuppr = signal(false);
  succes = signal('');

  ngOnInit() { this.charger(); }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.service.list().subscribe({
      next: (data) => { this.departements.set(data); this.chargement.set(false); },
      error: (e: HttpErrorResponse) => {
        this.erreur.set(e.error?.message ?? 'Impossible de charger les départements.');
        this.chargement.set(false);
      },
    });
  }

  creer() {
    if (this.nom.invalid) { this.nom.markAsTouched(); return; }
    this.envoi.set(true);
    this.erreurForm.set('');
    this.cree.set(null);
    this.succes.set('');
    this.service.creer(this.nom.value.trim()).subscribe({
      next: (dep) => {
        // Critère 2 : il apparaît dans la liste tout de suite (critère 3 : 0 employé)
        this.departements.update((l) => [...l, dep].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' })));
        this.cree.set(dep);
        this.nom.reset('');
        this.envoi.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreurForm.set(e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable. Vérifiez que Docker est lancé.' : 'Une erreur est survenue.'));
        this.envoi.set(false);
      },
    });
  }

  private trier(l: Departement[]) {
    return [...l].sort((a, b) => a.nom.localeCompare(b.nom, 'fr', { sensitivity: 'base' }));
  }

  private msg(e: HttpErrorResponse) {
    return e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable. Vérifiez que Docker est lancé.' : `Une erreur est survenue (code ${e.status}).`);
  }

  // ---- US12 : modifier le nom ----
  ouvrirModif(d: Departement) {
    this.aModifier.set(d);
    this.nomModif.reset(d.nom);
    this.erreurModif.set('');
    this.dlgModif().nativeElement.showModal();
  }
  fermerModif() { this.dlgModif().nativeElement.close(); }

  enregistrerModif() {
    const d = this.aModifier();
    if (!d) return;
    if (this.nomModif.invalid) { this.nomModif.markAsTouched(); return; }
    this.envoiModif.set(true);
    this.erreurModif.set('');
    this.service.modifier(d.id, this.nomModif.value.trim()).subscribe({
      next: (maj) => {
        // Critère 2 : la liste est mise à jour tout de suite, sans rechargement
        this.departements.update((l) => this.trier(l.map((x) => (x.id === maj.id ? maj : x))));
        this.succes.set(`Département renommé en « ${maj.nom} ».`);
        this.cree.set(null);
        this.envoiModif.set(false);
        this.fermerModif();
      },
      error: (e: HttpErrorResponse) => { this.erreurModif.set(this.msg(e)); this.envoiModif.set(false); },
    });
  }

  // ---- US13 : supprimer ----
  demanderSuppression(d: Departement) {
    this.aSupprimer.set(d);
    this.erreurSuppr.set('');
    this.dlgSuppr().nativeElement.showModal();
  }
  annulerSuppression() { this.dlgSuppr().nativeElement.close(); }

  confirmerSuppression() {
    const d = this.aSupprimer();
    if (!d) return;
    this.envoiSuppr.set(true);
    this.erreurSuppr.set('');
    this.service.supprimer(d.id).subscribe({
      next: () => {
        this.departements.update((l) => l.filter((x) => x.id !== d.id));
        this.succes.set(`Département « ${d.nom} » supprimé.`);
        this.cree.set(null);
        this.envoiSuppr.set(false);
        this.annulerSuppression();
      },
      // ex. 409 : des employés sont encore affectés -> message du serveur affiché dans la boîte
      error: (e: HttpErrorResponse) => { this.erreurSuppr.set(this.msg(e)); this.envoiSuppr.set(false); },
    });
  }

  initiales(nom: string) {
    return nom.trim().split(/\s+/).slice(0, 2).map((m) => m[0]).join('').toUpperCase();
  }
}