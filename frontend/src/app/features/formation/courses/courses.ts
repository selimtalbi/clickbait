import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CoursResume, FormationService } from '../formation.service';

@Component({
  selector: 'app-courses',
  imports: [RouterLink],
  templateUrl: './courses.html',
  styleUrl: './courses.css',
})
export class Courses implements OnInit {
  private service = inject(FormationService);

  cours = signal<CoursResume[]>([]);
  chargement = signal(true);
  erreur = signal('');

  // « 3 cours · 45 min au total » dans l'en-tête
  dureeTotale = computed(() => this.cours().reduce((somme, c) => somme + c.duree, 0));

  // Un cours est terminé quand toutes ses sections sont marquées terminées (US36).
  termine(c: CoursResume) {
    const p = c.progression;
    return !!p && p.total > 0 && p.terminees === p.total;
  }
  nbTermines = computed(() => this.cours().filter((c) => this.termine(c)).length);

  ngOnInit() {
    this.charger();
  }

  charger() {
    this.chargement.set(true);
    this.erreur.set('');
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
