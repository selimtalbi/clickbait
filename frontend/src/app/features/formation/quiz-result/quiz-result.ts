import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormationService, ResultatQuiz } from '../formation.service';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-quiz-result',
  imports: [RouterLink, DatePipe],
  templateUrl: './quiz-result.html',
  styleUrls: ['../formation.css', '../formation-progression.css'],
})
export class QuizResult implements OnInit {
  private service = inject(FormationService);
  private route = inject(ActivatedRoute);

  resultat = signal<ResultatQuiz | null>(null);
  chargement = signal(true);
  erreur = signal('');

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.obtenirResultat(id).subscribe({
      next: (data) => {
        this.resultat.set(data);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'Impossible de charger ce résultat.');
        this.chargement.set(false);
      },
    });
  }
}
