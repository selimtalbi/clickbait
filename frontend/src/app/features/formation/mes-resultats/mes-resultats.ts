import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormationService, TentativeResume } from '../formation.service';

@Component({
    selector: 'app-mes-resultats',
    imports: [RouterLink, DatePipe],
    template: `
    <h1>Mes résultats</h1>
    <p class="lead">Retrouvez toutes vos tentatives de quiz.</p>

    @if (chargement()) {
      <p class="state">Chargement…</p>
    } @else if (erreur()) {
      <p class="state state-error" role="alert">{{ erreur() }}</p>
    } @else if (tentatives().length === 0) {
      <p class="state">Vous n'avez pas encore passé de quiz.</p>
    } @else {
      <div class="grid">
        @for (t of tentatives(); track t.id) {
          <a class="card" [routerLink]="['/employe/resultats', t.id]">
            <span class="meta">{{ t.date | date: 'dd/MM/yyyy à HH:mm' }}</span>
            <h2>{{ t.quiz.titre }}</h2>
            <p>Score : {{ t.score }} / {{ t.total }} ({{ pourcentage(t) }} %)</p>
          </a>
        }
      </div>
    }
  `,
    styleUrl: '../formation.css',
})
export class MesResultats implements OnInit {
    private service = inject(FormationService);
    tentatives = signal<TentativeResume[]>([]);
    chargement = signal(true);
    erreur = signal('');

    ngOnInit() {
        this.service.mesTentatives().subscribe({
            next: (data) => { this.tentatives.set(data); this.chargement.set(false); },
            error: (err) => {
                this.erreur.set(err.error?.message ?? 'Impossible de charger vos résultats.');
                this.chargement.set(false);
            },
        });
    }

    pourcentage(t: TentativeResume) {
        return t.total ? Math.round((t.score / t.total) * 100) : 0;
    }
}