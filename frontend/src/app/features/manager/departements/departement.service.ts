import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Departement {
  id: number;
  nom: string;
  nombreEmployes: number;
}

@Injectable({ providedIn: 'root' })
export class DepartementService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/departements';

  list() { return this.http.get<Departement[]>(this.api); }
  creer(nom: string) { return this.http.post<Departement>(this.api, { nom }); }
  modifier(id: number, nom: string) { return this.http.patch<Departement>(`${this.api}/${id}`, { nom }); } // US12
  supprimer(id: number) { return this.http.delete<{ message: string }>(`${this.api}/${id}`); } // US13
}