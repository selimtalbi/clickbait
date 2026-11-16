import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Modele, ModeleService } from './modele.service';

@Component({
  selector: 'app-modeles',
  templateUrl: './modeles.html',
  styleUrl: './modeles.css',
})
export class Modeles implements OnInit {
  private service = inject(ModeleService);
  private router = inject(Router);

  modeles = signal<Modele[]>([]);
  chargement = signal(true);
  erreur = signal('');
  ouvert = signal<number | null>(null); // id du modèle dont l'aperçu est déplié
  selection = this.service.selection;

  ngOnInit() {
    this.service.list().subscribe({
      next: (data) => {
        this.modeles.set(data);
        this.chargement.set(false);
      },
      error: (err) => {
        this.erreur.set(err.error?.message ?? 'Impossible de charger les modèles.');
        this.chargement.set(false);
      },
    });
  }

  apercu(m: Modele) {
    this.ouvert.set(this.ouvert() === m.id ? null : m.id);
  }

  utiliser(m: Modele) {
    this.service.choisir(m);
    this.router.navigate(['/manager/campagnes/nouvelle']);
  }

  // "Support IT <support-it@x.com>" -> nom et adresse séparés
  nomExpediteur(m: Modele) {
    return /^(.*?)\s*<.+>$/.exec(m.expediteur)?.[1] || m.expediteur;
  }
  adresseExpediteur(m: Modele) {
    return /<(.+)>/.exec(m.expediteur)?.[1] ?? '';
  }
  initiales(m: Modele) {
    return this.nomExpediteur(m)
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((mot) => mot[0].toUpperCase())
      .join('');
  }

  // Aperçu réaliste : on remplace les variables par un exemple
  texteApercu(m: Modele) {
    return m.corps.replaceAll('{prenom}', 'Karim').replaceAll('{lien}', '[lien de suivi]');
  }
}
