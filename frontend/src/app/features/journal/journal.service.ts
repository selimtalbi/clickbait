import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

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

@Injectable({ providedIn: 'root' })
export class JournalService {
  private http = inject(HttpClient);
  private url = 'http://localhost:3000/api/admin/logs';

  lister(page: number) {
    return this.http.get<PageLogs>(this.url, { params: { page } });
  }
}