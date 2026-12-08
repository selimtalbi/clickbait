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

export interface Entreprise {
  id: number;
  nom: string;
  secteur: string | null;
  statut: 'ACTIVE' | 'SUSPENDUE';
  dateCreation: string;
  nombreEmployes: number;
}

export interface PageEntreprises {
  data: Entreprise[];
  page: number;
  totalPages: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class EntrepriseService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/entreprises';

  creer(data: CreerEntrepriseRequest) {
    return this.http.post<CreerEntrepriseResponse>(this.url, data);
  }

  lister(page: number) {
    return this.http.get<PageEntreprises>(this.url, { params: { page } });
  }
  
  obtenir(id: number) {
    return this.http.get<Omit<Entreprise, 'nombreEmployes'>>(`${this.url}/${id}`);
  }

  modifier(id: number, data: { nom: string; secteur: string }) {
    return this.http.put<Omit<Entreprise, 'nombreEmployes'>>(`${this.url}/${id}`, data);
  }
  changerStatut(id: number, statut: 'ACTIVE' | 'SUSPENDUE') {
    return this.http.patch<Omit<Entreprise, 'nombreEmployes'>>(`${this.url}/${id}/statut`, { statut });
  }
  supprimer(id: number, confirmationNom: string) {
    return this.http.delete<{
      message: string;
      entrepriseId: number;
    }>(`${this.url}/${id}`, {
      body: { confirmationNom },
    });
  }
}