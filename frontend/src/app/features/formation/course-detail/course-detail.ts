import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CoursDetail, FormationService } from '../formation.service';

@Component({
  selector: 'app-course-detail',
  imports: [RouterLink],
  templateUrl: './course-detail.html',
  styleUrls: ['../formation.css', '../formation-progression.css'],
})
export class CourseDetail implements OnInit {
  private service = inject(FormationService);
  private route = inject(ActivatedRoute);

  cours = signal<CoursDetail | null>(null);
  index = signal(0); // section affichée
  chargement = signal(true);
  erreur = signal('');
  marquage = signal(false); // enregistrement de la progression en cours
  erreurMarquage = signal('');

  section = computed(() => this.cours()?.sections[this.index()] ?? null);
  estDerniere = computed(() => {
    const c = this.cours();
    return !!c && this.index() === c.sections.length - 1;
  });

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.obtenirCours(id).subscribe({
      next: (data) => {
        this.cours.set(data);
        // On reprend à la première section non terminée.
        const premiere = data.sections.findIndex((s) => !s.terminee);
        this.index.set(premiere === -1 ? 0 : premiere);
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

  // US36 : marquer / démarquer la section affichée.
  basculerTerminee() {
    const c = this.cours();
    const s = this.section();
    if (!c || !s || this.marquage()) return;
    this.marquage.set(true);
    this.erreurMarquage.set('');
    this.service.marquerSection(c.id, s.id, !s.terminee).subscribe({
      next: (res) => {
        this.cours.update((cur) =>
          cur
            ? {
                ...cur,
                progression: res.progression,
                sections: cur.sections.map((x) => (x.id === res.sectionId ? { ...x, terminee: res.terminee } : x)),
              }
            : cur,
        );
        this.marquage.set(false);
      },
      error: (err) => {
        this.erreurMarquage.set(err.error?.message ?? "Impossible d'enregistrer votre progression.");
        this.marquage.set(false);
      },
    });
  }
}
