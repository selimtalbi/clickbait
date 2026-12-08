import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampagneService } from '../campagnes/campagne.service';

@Component({
  selector: 'app-rapports',
  imports: [RouterLink],
  templateUrl: './rapports.html',
  styleUrl: './rapports.css',
})
export class Rapports {
  private readonly campagnes = inject(CampagneService);
  readonly generation = signal(false);
  readonly erreur = signal('');

  telecharger(): void {
    if (this.generation()) return;
    this.generation.set(true);
    this.erreur.set('');
    this.campagnes.telechargerRapport().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const lien = document.createElement('a');
        const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
        lien.href = url;
        lien.download = `rapport-clickbait-${date}.pdf`;
        lien.click();
        URL.revokeObjectURL(url);
        this.generation.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de générer le rapport. Réessayez.');
        this.generation.set(false);
      },
    });
  }
}
