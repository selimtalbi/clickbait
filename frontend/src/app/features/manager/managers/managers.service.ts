import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Manager { id: number; prenom: string; nom: string; email: string; }
export interface ManagerCree { manager: Manager; motDePasseTemporaire: string; }

@Injectable({ providedIn: 'root' })
export class ManagersService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/managers';

  list() { return this.http.get<Manager[]>(this.api); }
  creer(data: { prenom: string; nom: string; email: string }) { return this.http.post<ManagerCree>(this.api, data); }
  supprimer(id: number) { return this.http.delete<{ message: string }>(`${this.api}/${id}`); }
}