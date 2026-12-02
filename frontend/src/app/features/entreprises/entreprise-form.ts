import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EntrepriseService, CreerEntrepriseResponse } from './entreprise.service';

@Component({
  selector: 'app-entreprise-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './entreprise-form.html',
  styleUrl: './entreprise-form.css',
})
export class EntrepriseForm implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(EntrepriseService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  // US06 : /admin/entreprises/:id/modifier => mode édition
  id = Number(this.route.snapshot.paramMap.get('id')) || null;
  edition = this.id !== null;

  secteurs = ['Finance', 'Santé', 'Industrie', 'Commerce', 'Éducation', 'Technologie', 'Services'];

  form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(150)]],
    secteur: [''],
    emailManager: ['', [Validators.required, Validators.email]],
    prenomManager: [''],
    nomManager: [''],
  });

  chargement = signal(false);
  erreur = signal('');
  resultat = signal<CreerEntrepriseResponse | null>(null);
  copie = signal(false);

  get f() { return this.form.controls; }
  invalide(c: AbstractControl) { return c.invalid && c.touched; }

  ngOnInit() {
    if (!this.edition) return;
    // En édition, les champs du manager ne sont pas utilisés
    this.f.emailManager.clearValidators();
    this.f.emailManager.updateValueAndValidity();

    this.chargement.set(true);
    this.service.obtenir(this.id!).subscribe({
      next: (e) => {
        this.form.patchValue({ nom: e.nom, secteur: e.secteur ?? '' });
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.chargement.set(false);
        this.erreur.set(e.error?.message ?? 'Impossible de charger cette entreprise.');
      },
    });
  }

  choisirSecteur(s: string) {
    this.f.secteur.setValue(this.f.secteur.value === s ? '' : s);
  }

  envoyer() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.chargement.set(true);
    this.erreur.set('');

    if (this.edition) {
      this.service.modifier(this.id!, { nom: v.nom.trim(), secteur: v.secteur.trim() }).subscribe({
        next: () => this.router.navigate(['/admin/entreprises']),
        error: (e: HttpErrorResponse) => this.gererErreur(e, "Seul un administrateur peut modifier une entreprise."),
      });
      return;
    }

    this.service.creer({
      nom: v.nom.trim(),
      secteur: v.secteur.trim() || undefined,
      emailManager: v.emailManager.trim(),
      prenomManager: v.prenomManager.trim() || undefined,
      nomManager: v.nomManager.trim() || undefined,
    }).subscribe({
      next: (res) => { this.resultat.set(res); this.form.reset(); this.chargement.set(false); },
      error: (e: HttpErrorResponse) => this.gererErreur(e, 'Seul un administrateur peut créer une entreprise.'),
    });
  }

  private gererErreur(e: HttpErrorResponse, message403: string) {
    this.chargement.set(false);
    const messages: Record<number, string> = {
      0: 'Le serveur est injoignable. Vérifiez que Docker est lancé.',
      401: 'Votre session a expiré. Reconnectez-vous.',
      403: message403,
    };
    this.erreur.set(e.error?.message ?? messages[e.status] ?? 'Une erreur est survenue.');
  }

  async copier() {
    const r = this.resultat();
    if (!r) return;
    try {
      await navigator.clipboard.writeText(r.motDePasseTemporaire);
      this.copie.set(true);
      setTimeout(() => this.copie.set(false), 2000);
    } catch { /* copie refusée : l'utilisateur copie à la main */ }
  }

  recommencer() { this.resultat.set(null); this.copie.set(false); }
}