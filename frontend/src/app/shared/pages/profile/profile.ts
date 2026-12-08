import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, ProfilUtilisateur } from '../../../core/services/auth';

// Un champ rempli uniquement d'espaces est considéré comme vide.
function nonVide(control: AbstractControl): ValidationErrors | null {
  return typeof control.value === 'string' && control.value.trim() === '' ? { required: true } : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

@Component({
  selector: 'app-profil',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfilComponent implements OnInit {
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);

  user = signal<ProfilUtilisateur | null>(null);
  chargement = signal(true);
  erreur = signal('');

  // US03 : édition de nom, prénom et email (département et rôle restent en lecture seule)
  edition = signal(false);
  enregistrement = signal(false);
  erreurFormulaire = signal('');
  succes = signal('');

  form = this.fb.nonNullable.group({
    prenom: ['', [nonVide, Validators.maxLength(100)]],
    nom: ['', [nonVide, Validators.maxLength(100)]],
    email: ['', [nonVide, Validators.maxLength(254), Validators.pattern(EMAIL)]],
  });

  libelleRole = computed(() => {
    switch (this.user()?.role) {
      case 'MANAGER': return 'Manager';
      case 'ADMIN': return 'Administrateur';
      default: return 'Employé';
    }
  });

  ngOnInit() {
    this.auth.profil().subscribe({
      next: (u) => {
        this.user.set(u);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger votre profil.');
        this.chargement.set(false);
      },
    });
  }

  modifier() {
    const u = this.user();
    if (!u) return;
    this.form.reset({ prenom: u.prenom, nom: u.nom, email: u.email });
    this.erreurFormulaire.set('');
    this.succes.set('');
    this.edition.set(true);
  }

  annuler() {
    this.edition.set(false);
    this.erreurFormulaire.set('');
  }

  // Message précis par champ, affiché sous l'input une fois touché.
  messageChamp(nom: 'prenom' | 'nom' | 'email'): string {
    const c = this.form.controls[nom];
    if (!(c.touched || c.dirty) || !c.errors) return '';
    if (c.errors['required']) {
      return { prenom: 'Le prénom est obligatoire.', nom: 'Le nom est obligatoire.', email: "L'adresse e-mail est obligatoire." }[nom];
    }
    if (c.errors['maxlength']) return 'Maximum 100 caractères.';
    if (c.errors['pattern']) return "L'adresse e-mail n'est pas valide.";
    return '';
  }

  enregistrer() {
    if (this.enregistrement()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.enregistrement.set(true);
    this.erreurFormulaire.set('');
    this.auth.modifierProfil({ prenom: v.prenom.trim(), nom: v.nom.trim(), email: v.email.trim() }).subscribe({
      next: (maj) => {
        this.user.set(maj); // visible immédiatement, sans rechargement
        this.edition.set(false);
        this.enregistrement.set(false);
        this.succes.set('Vos informations ont été mises à jour.');
      },
      error: (e: HttpErrorResponse) => {
        this.enregistrement.set(false);
        this.erreurFormulaire.set(
          e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable.' : "Impossible d'enregistrer les modifications."),
        );
      },
    });
  }
}
