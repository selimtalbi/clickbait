import { Component, OnInit, inject, signal } from '@angular/core';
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

  initiales(nom: string) {
    return nom.trim().split(/\s+/).slice(0, 2).map((m) => m[0]).join('').toUpperCase();
  }
}