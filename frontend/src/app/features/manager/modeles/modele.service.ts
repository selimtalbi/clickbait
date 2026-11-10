import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface Modele {
  id: number;
  nom: string;
  objet: string;
  expediteur: string; // ex. "Support IT <support-it@exemple.com>"
  corps: string; // contient {prenom} et {lien}
}

@Injectable({ providedIn: 'root' })
export class ModeleService {
  private http = inject(HttpClient);
  private api = 'http://localhost:3000/api/modeles';

  // Modèle choisi avec « Utiliser » (US21, critère 3).
  // Le formulaire de création de campagne (US22) lira `selection()` pour le récupérer.
  readonly selection = signal<Modele | null>(null);

  list() {
    return this.http.get<Modele[]>(this.api);
  }

  choisir(modele: Modele) {
    this.selection.set(modele);
  }
}
