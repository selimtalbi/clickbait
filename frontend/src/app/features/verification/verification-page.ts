import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EmailRecu, VerificationService } from './verification.service';

// Les indices sont écrits ici, par modèle, car il n'y en a que 3 : pas besoin
// de les stocker en base pour cette V1.
const INDICES: Record<string, string[]> = {
  'Faux support IT': [
    "L'adresse d'envoi (support-it@entreprise-securite.com) n'est pas un domaine de votre entreprise.",
    'Le message crée une urgence artificielle : « avant 18h ».',
    "On vous demande d'agir sur votre mot de passe, une information sensible, en un seul clic.",
  ],
  'Fausse facture fournisseur': [
    'Une facture inattendue doit être vérifiée auprès du fournisseur ou de la comptabilité avant toute action.',
    'Le délai « avant 16h » cherche à vous faire agir dans l’urgence.',
    "L'adresse cornpta-entreprise.example imite « compta » avec une lettre différente.",
  ],
  'Faux RH': [
    "L'adresse d'envoi (entreprise-rh-portail.com) n'est pas le domaine de votre entreprise.",
    'Le sujet pousse à confirmer dans l\'urgence, sans vérifier qui écrit vraiment.',
    "Un vrai message RH ne demande presque jamais une confirmation urgente par simple lien.",
  ],
};
const INDICES_PAR_DEFAUT = [
  "L'adresse d'envoi ne correspond pas à un domaine de votre entreprise.",
  'Le message crée un sentiment d\'urgence.',
  'On vous pousse à cliquer sans vérifier.',
];

@Component({
  selector: 'app-verification-page',
  imports: [RouterLink],
  templateUrl: './verification-page.html',
  styleUrl: './verification-page.css',
})
export class VerificationPage implements OnInit {
  private route = inject(ActivatedRoute);
  private service = inject(VerificationService);

  chargement = signal(true);
  erreur = signal(false);
  email = signal<EmailRecu | null>(null);

  // Les indices affichés dépendent du modèle reçu par CET employé.
  indices = computed(() => {
    const e = this.email();
    if (!e) return [];
    return INDICES[e.modeleNom] ?? INDICES_PAR_DEFAUT;
  });

  ngOnInit() {
    const code = this.route.snapshot.paramMap.get('code') ?? '';
    this.service.enregistrerClic(code).subscribe({
      next: (email) => {
        this.email.set(email);
        this.chargement.set(false);
      },
      error: () => {
        // Critère 4 : lien invalide ou expiré → page neutre, pas de détail technique.
        this.erreur.set(true);
        this.chargement.set(false);
      },
    });
  }
}
