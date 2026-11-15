import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface CourseProgress { id: number; title: string; duration: string; progress: number; }
interface Simulation { campaign: string; date: string; clicked: boolean; }

@Component({
  selector: 'app-employee-dashboard',
  imports: [RouterLink],
  template: `
    <header>
      <h1>Bonjour 👋</h1>
      <p class="sub">Voici où vous en êtes dans votre sensibilisation à la cybersécurité.</p>
    </header>

    <section class="stats">
      <div class="stat">
        <span class="label">Taux de réussite aux quiz</span>
        <strong>{{ successRate === null ? 'S/O' : successRate + ' %' }}</strong>
        <small>Un quiz est réussi à partir de 70 %.</small>
      </div>
      <div class="stat">
        <span class="label">Score de risque</span>
        <strong>{{ riskScore }}<span class="unit">/100</span></strong>
        <small class="pill" [class.low]="riskScore < 34" [class.mid]="riskScore >= 34 && riskScore < 67"
               [class.high]="riskScore >= 67">{{ riskLevel }}</small>
      </div>
      <div class="stat">
        <span class="label">Simulations reçues</span>
        <strong>{{ simulations.length }}</strong>
        <small>{{ clickedCount }} clic(s) sur un lien suspect</small>
      </div>
    </section>

    <section class="block">
      <div class="head">
        <h2>Mes formations</h2>
        <a routerLink="/employe/formations">Voir tous les cours</a>
      </div>
      @for (c of courses; track c.id) {
        <a class="course" [routerLink]="['/employe/formations', c.id]">
          <div>
            <strong>{{ c.title }}</strong>
            <small>{{ c.duration }}</small>
          </div>
          <div class="bar" role="progressbar" [attr.aria-valuenow]="c.progress" aria-valuemin="0" aria-valuemax="100">
            <span [style.width.%]="c.progress"></span>
          </div>
          <span class="pct">{{ c.progress }} %</span>
        </a>
      } @empty {
        <p class="empty">Aucun cours disponible pour le moment.</p>
      }
    </section>

    <section class="block">
      <div class="head"><h2>Mes dernières simulations</h2></div>
      @for (s of simulations; track s.campaign) {
        <div class="sim">
          <div><strong>{{ s.campaign }}</strong><small>{{ s.date }}</small></div>
          <span class="pill" [class.high]="s.clicked" [class.low]="!s.clicked">
            {{ s.clicked ? 'Vous avez cliqué' : 'Bien vu, pas de clic' }}
          </span>
        </div>
      } @empty {
        <p class="empty">Vous n'avez pas encore reçu de simulation.</p>
      }
    </section>
  `,
  styles: `
    :host { color: #1f1b16; font-family: system-ui, sans-serif; }
    h1 { font-size: 2.2rem; margin: 0 0 6px; letter-spacing: -.02em; }
    h2 { font-size: 1.15rem; margin: 0; }
    .sub { margin: 0 0 32px; color: #6b655c; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin-bottom: 36px; }
    .stat { background: #fff; border: 1px solid #eadfd1; border-radius: 16px; padding: 20px;
      display: flex; flex-direction: column; gap: 6px; }
    .stat .label { font-size: .85rem; color: #6b655c; }
    .stat strong { font-size: 2rem; line-height: 1.1; }
    .unit { font-size: 1rem; color: #8d867c; font-weight: 500; }
    small { color: #8d867c; }
    .block { background: #fff; border: 1px solid #eadfd1; border-radius: 16px; padding: 20px 24px; margin-bottom: 24px; }
    .head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
    .head a { color: #d4452a; font-size: .9rem; }
    .course { display: grid; grid-template-columns: 1fr 140px 44px; gap: 16px; align-items: center;
      padding: 14px 0; border-top: 1px solid #f1e8dc; color: inherit; text-decoration: none; }
    .course small, .sim small { display: block; }
    .course:hover strong { color: #d4452a; }
    .bar { height: 8px; border-radius: 99px; background: #f1e8dc; overflow: hidden; }
    .bar span { display: block; height: 100%; background: #0f3d3e; border-radius: 99px; }
    .pct { text-align: right; font-size: .9rem; color: #6b655c; }
    .sim { display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 14px 0; border-top: 1px solid #f1e8dc; }
    .pill { display: inline-block; width: fit-content; padding: 3px 10px; border-radius: 99px;
      font-size: .8rem; background: #eee; color: #444; }
    .pill.low { background: #e1f1e4; color: #1d5a2c; }
    .pill.mid { background: #fff0c9; color: #7a5600; }
    .pill.high { background: #fde0d9; color: #a3321b; }
    .empty { color: #8d867c; padding: 14px 0; margin: 0; }
    @media (max-width: 640px) { .course { grid-template-columns: 1fr 80px 40px; } h1 { font-size: 1.7rem; } }
  `,
})
export class EmployeeDashboard {
  // TODO: remplacer ces données de démonstration par des appels API
  // (US36 progression, US40 taux de réussite, US41 simulations, US42 score de risque).
  courses: CourseProgress[] = [
    { id: 1, title: 'Reconnaître un email de phishing', duration: '15 min', progress: 60 },
    { id: 2, title: 'Mots de passe et authentification', duration: '10 min', progress: 0 },
  ];
  simulations: Simulation[] = [
    { campaign: 'Faux support IT', date: '12 nov. 2026', clicked: true },
    { campaign: 'Faux colis', date: '5 nov. 2026', clicked: false },
  ];
  successRate: number | null = null;
  riskScore = 45;

  get clickedCount() { return this.simulations.filter(s => s.clicked).length; }
  get riskLevel() { return this.riskScore < 34 ? 'Faible' : this.riskScore < 67 ? 'Moyen' : 'Élevé'; }
}
