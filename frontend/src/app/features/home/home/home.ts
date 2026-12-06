import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    @if (role === 'MANAGER') {
      <main class="manager-home">
        <span class="eyebrow"><i></i> Espace Manager</span>
        <h1>Tableau de bord</h1>
        <p class="intro">Suivez vos simulations et préparez un rapport clair à partager avec votre direction.</p>
        <section class="actions" aria-label="Actions principales">
          <a class="action primary" routerLink="/manager/campagnes"><span class="material-symbols-outlined">send</span><span><strong>Gérer les campagnes</strong><small>Créer des simulations et consulter leurs résultats</small></span><span class="material-symbols-outlined arrow">arrow_forward</span></a>
          <a class="action" routerLink="/manager/rapports"><span class="material-symbols-outlined">picture_as_pdf</span><span><strong>Rapport PDF</strong><small>Télécharger les indicateurs et résultats de l’entreprise</small></span><span class="material-symbols-outlined arrow">arrow_forward</span></a>
        </section>
      </main>
    } @else {
      <h1>{{ title }}</h1><p>Logged in as: {{ role }}</p>
      @if (role === 'EMPLOYE') { <a routerLink="/employe/formations">Mes formations</a> }
      <button (click)="logout()">Logout</button>
    }
  `,
  styles: [`
    .manager-home{max-width:1080px;margin:0 auto;color:var(--cb-text);font-family:var(--cb-font-body)}
    .eyebrow{display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;background:var(--cb-surface-high);color:var(--cb-text-soft);font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
    .eyebrow i{width:8px;height:8px;border-radius:50%;background:var(--cb-coral);animation:pulse 1.5s infinite}
    h1{margin:14px 0 10px;color:var(--cb-primary);font:800 36px/1 var(--cb-font-title)}.intro{max-width:660px;margin:0 0 30px;color:var(--cb-text-soft);line-height:1.6}
    .actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}.action{display:flex;align-items:center;gap:16px;min-height:126px;padding:24px;border-radius:28px;background:var(--cb-white);box-shadow:0 6px 20px rgba(0,52,65,.08);color:var(--cb-primary);text-decoration:none;transition:transform .18s,box-shadow .18s}.action:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(0,52,65,.12)}.action>.material-symbols-outlined:first-child{display:grid;place-items:center;flex:0 0 52px;width:52px;height:52px;border-radius:18px;background:var(--cb-surface-container);font-size:26px}.action.primary>.material-symbols-outlined:first-child{background:var(--cb-coral-soft)}.action span:nth-child(2){display:grid;gap:6px;flex:1;min-width:0}.action strong{font-size:18px}.action small{color:var(--cb-text-soft);font-size:13px;line-height:1.45}.arrow{font-size:20px;color:var(--cb-text-soft)}@keyframes pulse{50%{opacity:.35}}@media(max-width:640px){.actions{grid-template-columns:1fr}.action{min-height:110px;padding:20px}h1{font-size:32px}}
  `],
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
