import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CoursDetail, FormationService } from '../formation.service';

@Component({
  selector: 'app-course-detail',
  imports: [RouterLink],
  templateUrl: './course-detail.html',
  styleUrl: '../formation.css',
})
export class CourseDetail implements OnInit {
  private service = inject(FormationService);
  private route = inject(ActivatedRoute);

  cours = signal<CoursDetail | null>(null);
  index = signal(0); // section affichée
  chargement = signal(true);
  erreur = signal('');

  section = computed(() => this.cours()?.sections[this.index()] ?? null);
  estDerniere = computed(() => {
    const c = this.cours();
    return !!c && this.index() === c.sections.length - 1;
  });
  pourcentage = computed(() => {
    const c = this.cours();
    return c && c.sections.length ? Math.round(((this.index() + 1) / c.sections.length) * 100) : 0;
  });

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.obtenirCours(id).subscribe({
      next: (data) => {
        this.cours.set(data);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'Impossible de charger ce cours.');
        this.chargement.set(false);
      },
    });
  }

  precedente() {
    if (this.index() > 0) this.index.update((i) => i - 1);
  }
  suivante() {
    if (!this.estDerniere()) this.index.update((i) => i + 1);
  }
}
