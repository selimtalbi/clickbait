import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface CreerEntrepriseRequest {
  nom: string;
  secteur?: string;
  emailManager: string;
  prenomManager?: string;
  nomManager?: string;
}

export interface CreerEntrepriseResponse {
  entreprise: { id: number; nom: string; secteur: string | null; statut: string; dateCreation: string };
  emailManager: string;
  motDePasseTemporaire: string;
}

@Injectable({ providedIn: 'root' })
export class EntrepriseService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/entreprises';

  creer(data: CreerEntrepriseRequest) {
    return this.http.post<CreerEntrepriseResponse>(this.url, data);
  }
}