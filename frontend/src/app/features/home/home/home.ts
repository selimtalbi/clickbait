import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-home',
  template: `
    <h1>{{ title }}</h1>
    <p>Logged in as: {{ role }}</p>
    <button (click)="logout()">Logout</button>
  `,
})
export class Home {
  private auth = inject(AuthService);
  private router = inject(Router);
  title = inject(ActivatedRoute).snapshot.data['title'];
  role = this.auth.getRole();

  logout() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}