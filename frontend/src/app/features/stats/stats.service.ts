import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface StatsGlobales {
  entreprisesActives: number;
  entreprisesTotal: number;
  employes: number;
  campagnes: number;
  envoyes: number;
  pieges: number;
  tauxClicMoyen: number | null;
}

@Injectable({ providedIn: 'root' })
export class StatsService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/admin/stats';

  globales() {
    return this.http.get<StatsGlobales>(this.url);
  }
}