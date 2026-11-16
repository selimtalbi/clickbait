import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Employe {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  departementId: number | null;
  departementNom: string | null;
}

export interface DepartementCompte {
  id: number;
  nom: string;
  nombreEmployes: number;
}

export interface ResultatAffectation {
  affectes: number;
  departements: DepartementCompte[];
}

@Injectable({ providedIn: 'root' })
export class AffectationService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api';

  departements() { return this.http.get<DepartementCompte[]>(`${this.api}/departements`); }
  employes() { return this.http.get<Employe[]>(`${this.api}/employes/tous`); }
  affecter(departementId: number, employeIds: number[]) {
    return this.http.patch<ResultatAffectation>(`${this.api}/departements/${departementId}/employes`, { employeIds });
  }
}