import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EntrepriseService, CreerEntrepriseResponse } from './entreprise.service';

@Component({
  selector: 'app-entreprise-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './entreprise-form.html',
  styleUrl: './entreprise-form.css',
})
export class EntrepriseForm {
  private fb = inject(FormBuilder);
  private service = inject(EntrepriseService);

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

  choisirSecteur(s: string) {
    this.f.secteur.setValue(this.f.secteur.value === s ? '' : s);
  }

  envoyer() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.chargement.set(true);
    this.erreur.set('');

    this.service.creer({
      nom: v.nom.trim(),
      secteur: v.secteur.trim() || undefined,
      emailManager: v.emailManager.trim(),
      prenomManager: v.prenomManager.trim() || undefined,
      nomManager: v.nomManager.trim() || undefined,
    }).subscribe({
      next: (res) => { this.resultat.set(res); this.form.reset(); this.chargement.set(false); },
      error: (e: HttpErrorResponse) => {
        this.chargement.set(false);
        const messages: Record<number, string> = {
          0: 'Le serveur est injoignable. Vérifiez que Docker est lancé.',
          401: 'Votre session a expiré. Reconnectez-vous.',
          403: 'Seul un administrateur peut créer une entreprise.',
        };
        this.erreur.set(e.error?.message ?? messages[e.status] ?? 'Une erreur est survenue.');
      },
    });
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