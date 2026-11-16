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

@Injectable({ providedIn: 'root' })
export class CampagneService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/campagnes';

  creer(campagne: NouvelleCampagne) {
    return this.http.post<CampagneCreee>(this.api, campagne);
  }
}