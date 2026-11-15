import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CoursResume, FormationService } from '../formation.service';

@Component({
  selector: 'app-courses',
  imports: [RouterLink],
  templateUrl: './courses.html',
  styleUrl: '../formation.css',
})
export class Courses implements OnInit {
  private service = inject(FormationService);

  cours = signal<CoursResume[]>([]);
  chargement = signal(true);
  erreur = signal('');

  ngOnInit() {
    this.service.listerCours().subscribe({
      next: (data) => {
        this.cours.set(data);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'Impossible de charger les cours.');
        this.chargement.set(false);
      },
    });
  }
}
