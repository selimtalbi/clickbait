import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface NouvelleCampagne {
  nom: string;
  modeleEmailId: number;
  departementIds: number[];
}

export interface CampagneCreee {
  id: number;
  nom: string;
  statut: string; // 'BROUILLON'
  modeleEmailId: number;
  nombreCibles: number;
}

export interface CampagneListee {
  id: number;
  nom: string;
  statut: 'BROUILLON' | 'PROGRAMMEE' | 'EN_COURS' | 'TERMINEE';
  creeLe: string;
  dateLancement: string | null;
  modeleNom: string;
  nombreCibles: number;
}


// US24 : réponse de GET /campagnes/:id/lancement
export interface ApercuLancement {
  id: number;
  nom: string;
  statut: string;
  nombreDestinataires: number;
}

// US24 : réponse de POST /campagnes/:id/lancer
export interface ResultatLancement {
  id: number;
  nom: string;
  statut: string; // 'EN_COURS'
  envoyes: number;
  echecs: number;
}

@Injectable({ providedIn: 'root' })
export class CampagneService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/campagnes';

  creer(campagne: NouvelleCampagne) {
    return this.http.post<CampagneCreee>(this.api, campagne);
  }

  lister() {
    return this.http.get<CampagneListee[]>(this.api);
  }
  
  // US24 : combien d'employés vont recevoir l'email ?
  apercuLancement(id: number) {
    return this.http.get<ApercuLancement>(`${this.api}/${id}/lancement`);
  }

  // US24 : envoie les emails et passe la campagne à EN_COURS
  lancer(id: number) {
    return this.http.post<ResultatLancement>(`${this.api}/${id}/lancer`, {});
  }
}
