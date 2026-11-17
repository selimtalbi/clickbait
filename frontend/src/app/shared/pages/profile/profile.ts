import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth'; // adaptez le chemin

interface Utilisateur {
  prenom: string;
  nom: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYE';
}

@Component({
  selector: 'app-profil',
  imports: [RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css',
})
export class ProfilComponent implements OnInit {
  private auth = inject(AuthService);

  user = signal<Utilisateur | null>(null);
  chargement = signal(true);
  erreur = signal('');

  libelleRole = computed(() => {
    switch (this.user()?.role) {
      case 'MANAGER': return 'Manager';
      case 'ADMIN': return 'Administrateur';
      default: return 'Employé';
    }
  });

  ngOnInit() {
    this.auth.profil().subscribe({
      next: (u) => {
        this.user.set(u as Utilisateur);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger votre profil.');
        this.chargement.set(false);
      },
    });
  }
}