import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface LigneActivite {
  id: number;
  nom: string;
  statut: 'ACTIVE' | 'SUSPENDUE';
  derniereActivite: string | null;
  campagnesEnCours: number;
}

export interface CampagneEnCours {
  id: number;
  nom: string;
  statut: string;
  dateLancement: string | null;
  entrepriseId: number;
  entrepriseNom: string;
}

export interface Activite {
  entreprises: LigneActivite[];
  campagnesEnCours: CampagneEnCours[];
}

@Injectable({ providedIn: 'root' })
export class ActiviteService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/admin/activite';

  supervision() {
    return this.http.get<Activite>(this.url);
  }
}
