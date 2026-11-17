import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// US25 : ce que la page affiche après le clic. Rien sur l'employé (critère 4 du backlog).
export interface EmailRecu {
  modeleNom: string;
  objet: string;
  expediteur: string;
}

@Injectable({ providedIn: 'root' })
export class VerificationService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/verification';

  // Route PUBLIQUE côté backend : aucun jeton n'est nécessaire ici.
  enregistrerClic(code: string) {
    return this.http.get<EmailRecu>(`${this.api}/${code}`);
  }
}