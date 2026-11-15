import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormationService, Quiz as QuizData } from '../formation.service';

@Component({
  selector: 'app-quiz',
  imports: [RouterLink],
  templateUrl: './quiz.html',
  styleUrl: '../formation.css',
})
export class Quiz implements OnInit {
  private service = inject(FormationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  coursId = Number(this.route.snapshot.paramMap.get('id'));
  quiz = signal<QuizData | null>(null);
  choix = signal<Record<number, number>>({}); // questionId -> index de l'option
  chargement = signal(true);
  envoi = signal(false);
  erreur = signal('');

  // Critère US37-2 : la soumission est impossible tant que tout n'est pas répondu.
  toutRepondu = computed(() => {
    const q = this.quiz();
    return !!q && q.questions.length > 0 && q.questions.every((x) => this.choix()[x.id] !== undefined);
  });
  restantes = computed(() => (this.quiz()?.questions.length ?? 0) - Object.keys(this.choix()).length);

  ngOnInit() {
    this.service.obtenirQuiz(this.coursId).subscribe({
      next: (data) => {
        this.quiz.set(data);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'Impossible de charger le quiz.');
        this.chargement.set(false);
      },
    });
  }

  choisir(questionId: number, index: number) {
    this.choix.update((c) => ({ ...c, [questionId]: index }));
  }

  soumettre() {
    const q = this.quiz();
    if (!q || !this.toutRepondu() || this.envoi()) return;
    this.envoi.set(true);
    this.erreur.set('');
    const reponses = q.questions.map((x) => ({ questionId: x.id, choix: this.choix()[x.id] }));
    this.service.soumettreQuiz(this.coursId, reponses).subscribe({
      next: (res) => this.router.navigate(['/employe/resultats', res.id], { replaceUrl: true }),
      error: (err) => {
        this.erreur.set(err.error?.message ?? "Impossible d'envoyer vos réponses.");
        this.envoi.set(false);
      },
    });
  }

}
