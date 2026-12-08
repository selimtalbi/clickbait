// frontend/src/app/features/manager/dashboard/dashboard.ts
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardService, TableauDeBord } from './dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private api = inject(DashboardService);

  donnees = signal<TableauDeBord | null>(null);
  chargement = signal(true);
  erreur = signal('');
  readonly graduations = [0, 20, 40, 60, 80, 100];
  private readonly circonference = 2 * Math.PI * 34; // anneau de rayon 34

  evolution = computed(() => this.donnees()?.evolution ?? []);
  completionParCours = computed(() => this.donnees()?.completionParCours ?? []);
  assezDeDonnees = computed(() => (this.donnees()?.nombreCampagnesTerminees ?? 0) >= 2);

  points = computed(() => {
    const d = this.evolution();
    return d
      .map((c, i) => (c.tauxClic === null ? null : { id: c.id, nom: c.nom, taux: c.tauxClic, x: this.x(i, d.length), y: this.y(c.tauxClic) }))
      .filter((p): p is NonNullable<typeof p> => p !== null);
  });
  chemin = computed(() => this.points().map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' '));

  ngOnInit() { this.charger(); }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
    this.api.get().subscribe({
      next: (d) => { this.donnees.set(d); this.chargement.set(false); },
      error: (e) => {
        this.erreur.set(e.error?.message ?? 'Impossible de charger le tableau de bord.');
        this.chargement.set(false);
      },
    });
  }

  pct(v: number | null) { return v === null ? 'S/O' : `${v.toFixed(1)} %`; }
  dash(v: number | null) {
    const p = Math.max(0, Math.min(100, v ?? 0));
    return `${(p / 100) * this.circonference} ${this.circonference}`;
  }
  x(i: number, n: number) { return n < 2 ? 72 : 72 + (i * 760) / (n - 1); }
  y(v: number) { return 258 - v * 2.3; }
  libelle(n: string) { return n.length > 13 ? n.slice(0, 12) + '\u2026' : n; }
}
