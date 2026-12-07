import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// US41
export interface SimulationRecue {
  id: number;
  campagne: string;
  dateReception: string; // ISO
  clique: boolean;
  dateClic: string | null;
}

// US42
export type NiveauRisque = 'FAIBLE' | 'MOYEN' | 'ELEVE';
export interface RisquePersonnel {
  score: number | null; // 0 à 100, null = pas encore de données
  niveau: NiveauRisque | null;
  simulations: { recus: number; cliques: number; tauxClic: number | null };
  quiz: { passes: number; reussis: number; tauxReussite: number | null };
  formule: { poids: { simulations: number; quiz: number }; seuils: { moyen: number; eleve: number }; description: string };
}

@Injectable({ providedIn: 'root' })
export class SuiviService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/suivi';

  simulations() { return this.http.get<SimulationRecue[]>(`${this.api}/simulations`); }
  risque() { return this.http.get<RisquePersonnel>(`${this.api}/risque`); }
}
