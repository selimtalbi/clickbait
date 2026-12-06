import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface LogEntry {
  id: number;
  date: string;
  action: string;
  email: string | null;
  role: string | null;
}

export interface PageLogs {
  data: LogEntry[];
  page: number;
  totalPages: number;
  total: number;
}

export interface FiltresJournal {
  q?: string;
  dateDebut?: string;
  dateFin?: string;
  utilisateur?: string;
  type?: 'connexions' | '';
}

@Injectable({ providedIn: 'root' })
export class JournalService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/admin/logs';

  lister(page: number, filtres: FiltresJournal = {}) {
    let params = new HttpParams().set('page', page);
    for (const [cle, valeur] of Object.entries(filtres)) {
      if (valeur) params = params.set(cle, valeur);
    }
    return this.http.get<PageLogs>(this.url, { params });
  }
}