import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface Employe {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  departementId: number | null;
  departementNom: string | null;
}

export interface PageEmployes {
  data: Employe[];
  page: number;
  totalPages: number;
  total: number;
}

export interface DepartementLite { id: number; nom: string; nombreEmployes: number; }

export interface NouvelEmploye {
  prenom: string;
  nom: string;
  email: string;
  departementId: number | null;
}

export interface EmployeCree {
  employe: Employe;
  motDePasseTemporaire: string;
}

@Injectable({ providedIn: 'root' })
export class EmployesService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api';

  list(page: number, q: string, departementId: number | 'none' | null) {
    let params = new HttpParams().set('page', page);
    if (q.trim()) params = params.set('q', q.trim());
    if (departementId !== null) params = params.set('departementId', departementId);
    return this.http.get<PageEmployes>(`${this.api}/employes`, { params });
  }

  creer(data: NouvelEmploye) { return this.http.post<EmployeCree>(`${this.api}/employes`, data); }
  departements() { return this.http.get<DepartementLite[]>(`${this.api}/departements`); }
}