// frontend/src/app/features/manager/dashboard/dashboard.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface PointEvolution {
  id: number;
  nom: string;
  dateLancement: string | null;
  envoyes: number;
  pieges: number;
  tauxClic: number | null;
}

export interface TableauDeBord {
  employes: number;
  campagnes: number;
  campagnesParStatut: Record<string, number>;
  envoyes: number;
  pieges: number;
  tauxClic: number | null;
  tauxCompletion: number | null;
  evolution: PointEvolution[];
  nombreCampagnesTerminees: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/dashboard';

  get() { return this.http.get<TableauDeBord>(this.api); }
}
