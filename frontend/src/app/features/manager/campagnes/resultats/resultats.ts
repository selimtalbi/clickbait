import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { DepartementVulnerable, LigneClic, ResultatsService, StatistiquesCampagne, TriClics } from './resultats.service';

@Component({
  selector: 'app-resultats',
  imports: [DatePipe, RouterLink],
  templateUrl: './resultats.html',
  styleUrl: './resultats.css',
})
export class Resultats implements OnInit {
  private readonly api = inject(ResultatsService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly stats = signal<StatistiquesCampagne | null>(null);
  readonly clics = signal<LigneClic[]>([]);
  readonly departements = signal<DepartementVulnerable[]>([]); // US33
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);
  readonly tri = signal<TriClics>('date');
  readonly ordre = signal<'asc' | 'desc'>('desc');

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set(null);
    forkJoin({
      stats: this.api.statistiques(this.id),
      clics: this.api.clics(this.id, this.tri(), this.ordre()),
      departements: this.api.departements(this.id),
    }).subscribe({
      next: ({ stats, clics, departements }) => {
        this.stats.set(stats);
        this.clics.set(clics);
        this.departements.set(departements);
        this.chargement.set(false);
        // US30 critère 3 : la liste (US31) et le nombre de piégés doivent concorder.
        if (clics.length !== stats.pieges) console.warn('Incohérence US30/US31', stats.pieges, clics.length);
      },
      error: (err) => {
        this.erreur.set(err?.error?.message ?? 'Impossible de charger les résultats.');
        this.chargement.set(false);
      },
    });
  }

  trierPar(colonne: TriClics): void {
    if (this.tri() === colonne) {
      this.ordre.update((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      this.tri.set(colonne);
      this.ordre.set(colonne === 'date' ? 'desc' : 'asc');
    }
    this.charger();
  }
}