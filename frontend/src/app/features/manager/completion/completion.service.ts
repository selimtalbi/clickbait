import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

export interface CoursCompletion {
  id: number;
  titre: string;
  nombreSections: number;
  totalEmployes: number;
  termines: number;
  taux: number | null; // % à 1 décimale, null = aucun employé
}

export interface ResumeCompletion {
  departement: { id: number; nom: string } | null;
  totalEmployes: number;
  cours: CoursCompletion[];
  global: { termines: number; possibles: number; taux: number | null };
}

export interface EmployeNonTermine {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  departement: string | null;
  sectionsFaites: number;
  sectionsTotal: number;
}

export interface DetailNonTermines {
  cours: { id: number; titre: string };
  employes: EmployeNonTermine[];
}

@Injectable({ providedIn: 'root' })
export class CompletionService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/completion';

  private params(departementId: number | null) {
    return departementId === null ? new HttpParams() : new HttpParams().set('departementId', departementId);
  }

  resume(departementId: number | null) {
    return this.http.get<ResumeCompletion>(this.api, { params: this.params(departementId) });
  }

  nonTermines(coursId: number, departementId: number | null) {
    return this.http.get<DetailNonTermines>(`${this.api}/cours/${coursId}/non-termines`, { params: this.params(departementId) });
  }
}
