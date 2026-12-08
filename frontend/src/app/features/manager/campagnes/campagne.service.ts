import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface NouvelleCampagne {
  nom: string;
  modeleEmailId: number;
  departementIds: number[];
}

export interface CampagneEvolution { id: number; nom: string; dateLancement: string; envoyes: number; pieges: number; tauxClic: number | null; }

export interface CampagneCreee {
  id: number;
  nom: string;
  statut: string; // 'BROUILLON'
  modeleEmailId: number;
  nombreCibles: number;
}

// US26 : réponse de GET /campagnes/:id (sert à pré-remplir le formulaire de modification)
export interface CampagneDetail {
  id: number;
  nom: string;
  statut: 'BROUILLON' | 'PROGRAMMEE' | 'EN_COURS' | 'TERMINEE';
  modeleEmailId: number;
  departementIds: number[];
  nombreCibles: number;
  dateProgrammation: string | null;
  modifiable: boolean; // false dès que la campagne est lancée
}

export interface CampagneListee {
  id: number;
  nom: string;
  statut: 'BROUILLON' | 'PROGRAMMEE' | 'EN_COURS' | 'TERMINEE';
  creeLe: string;
  dateLancement: string | null;
  dateProgrammation: string | null;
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

  telechargerRapport() {
    return this.http.get('http://localhost:3000/api/rapports/pdf', { responseType: 'blob' });
  }

  evolution() { return this.http.get<CampagneEvolution[]>(`${this.api}/evolution`); }

  terminer(id: number) { return this.http.post<{ id: number; nom: string; statut: 'TERMINEE' }>(`${this.api}/${id}/terminer`, {}); }

  creer(campagne: NouvelleCampagne) {
    return this.http.post<CampagneCreee>(this.api, campagne);
  }

  lister() {
    return this.http.get<CampagneListee[]>(this.api);
  }

  // US26 : une campagne, pour pré-remplir le formulaire
  obtenir(id: number) {
    return this.http.get<CampagneDetail>(`${this.api}/${id}`);
  }

  // US26 : enregistre les modifications d'une campagne non lancée
  modifier(id: number, campagne: NouvelleCampagne) {
    return this.http.patch<CampagneCreee>(`${this.api}/${id}`, campagne);
  }

  // US27 : les envois liés sont supprimés côté serveur avec la campagne.
  supprimer(id: number) {
    return this.http.delete<{ id: number }>(`${this.api}/${id}`);
  }

  programmer(id: number, dateProgrammation: string) {
    return this.http.post<CampagneCreee & { dateProgrammation: string }>(`${this.api}/${id}/programmer`, { dateProgrammation });
  }

  annulerProgrammation(id: number) {
    return this.http.delete<CampagneCreee>(`${this.api}/${id}/programmer`);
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
