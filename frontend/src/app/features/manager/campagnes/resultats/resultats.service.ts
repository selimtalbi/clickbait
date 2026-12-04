import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';


export interface StatistiquesCampagne {
  campagne: { id: number; nom: string; statut: string };
  envoyes: number;           // US29: successful sends
  echecs: number;            // US29: failures, shown separately
  pieges: number;            // US30: distinct employees who clicked
  tauxClic: number | null;   // US30: % with 1 decimal, null when nothing was sent
  emailsOuverts?: number;    // US32: optional so an older API displays safely
  tauxOuverture?: number | null;
}

export interface LigneClic {
  utilisateurId: number;
  nom: string;
  departement: string | null;
  dateClic: string;          // ISO date
}

export type TriClics = 'departement' | 'date';

@Injectable({ providedIn: 'root' })
export class ResultatsService {
  private readonly http = inject(HttpClient);
  private readonly base = `http://localhost:3000/api/campagnes`;

  statistiques(campagneId: number): Observable<StatistiquesCampagne> {
    return this.http.get<StatistiquesCampagne>(`${this.base}/${campagneId}/statistiques`);
  }

  clics(campagneId: number, tri: TriClics, ordre: 'asc' | 'desc'): Observable<LigneClic[]> {
    const params = new HttpParams().set('tri', tri).set('ordre', ordre);
    return this.http.get<LigneClic[]>(`${this.base}/${campagneId}/clics`, { params });
  }
}
