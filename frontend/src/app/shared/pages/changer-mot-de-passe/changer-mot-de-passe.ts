import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth'; // adaptez le chemin

function confirmationIdentique(group: AbstractControl) {
  const n = group.get('nouveauMotDePasse')?.value;
  const c = group.get('confirmation')?.value;
  return n === c ? null : { confirmationDifferente: true };
}

type ChampVisible = 'ancien' | 'nouveau' | 'confirmation';

@Component({
  selector: 'app-changer-mot-de-passe',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './changer-mot-de-passe.html',
  styleUrl: './changer-mot-de-passe.css',
})
export class ChangerMotDePasseComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  succes = '';
  erreur = '';
  chargement = false;

  // Affichage / masquage de chaque champ
  voir: Record<ChampVisible, boolean> = { ancien: false, nouveau: false, confirmation: false };

  form = this.fb.nonNullable.group(
    {
      ancienMotDePasse: ['', Validators.required],
      nouveauMotDePasse: [
        '',
        [Validators.required, Validators.minLength(8), Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/)],
      ],
      confirmation: ['', Validators.required],
    },
    { validators: confirmationIdentique }
  );

  get nouveau() {
    return this.form.controls.nouveauMotDePasse;
  }

  // Règles affichées sous le champ « Nouveau mot de passe »
  get regles() {
    const v = this.nouveau.value ?? '';
    return [
      { label: 'Au moins 8 caractères', ok: v.length >= 8 },
      { label: 'Une majuscule', ok: /[A-Z]/.test(v) },
      { label: 'Un chiffre', ok: /\d/.test(v) },
    ];
  }

  // Indicateur de force : 0 à 3
  get score() {
    return this.regles.filter((r) => r.ok).length;
  }

  get niveau() {
    return ['', 'Faible', 'Moyen', 'Solide'][this.score];
  }

  // Message « confirmation identique » : seulement après interaction avec le champ
  get confirmationDifferente() {
    const c = this.form.controls.confirmation;
    return c.touched && c.value !== this.nouveau.value;
  }

  basculer(champ: ChampVisible) {
    this.voir[champ] = !this.voir[champ];
  }

  envoyer() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.chargement = true;
    this.erreur = '';
    this.succes = '';

    this.auth.changerMotDePasse(this.form.getRawValue()).subscribe({
      next: (r) => {
        this.succes = r.message;
        this.form.reset();
        this.voir = { ancien: false, nouveau: false, confirmation: false };
        this.chargement = false;
        this.cdr.markForCheck();
        // option : this.auth.logout(); this.router.navigate(['/login']);
      },
      error: (err) => {
        this.erreur = err.error?.message ?? 'Erreur lors de la modification';
        this.chargement = false;
        this.cdr.markForCheck();
      },
    });
  }
  get lienProfil(): string {
    const role = this.auth.getRole();            // adaptez : getRole(), role(), user?.role...
    return role === 'MANAGER' ? '/manager/profile' : '/employe/profile';   // adaptez les routes
  }
}