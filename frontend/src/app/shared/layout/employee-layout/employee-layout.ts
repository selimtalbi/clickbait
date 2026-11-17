import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-employee-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <nav class="rail" aria-label="Navigation employé">
        <div class="brand">
          <div class="logo" aria-hidden="true">CB</div>
          <div class="label brand-text">
            <strong>ClickBait</strong>
            <small>Espace Employé</small>
          </div>
        </div>

        <a class="item" routerLink="/employe" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">
          <span class="ic"><svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg></span>
          <span class="label">Tableau de bord</span>
        </a>
        <a class="item" routerLink="/employe/formations" routerLinkActive="on">
          <span class="ic"><svg viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/></svg></span>
          <span class="label">Formations</span>
        </a>
        <!-- À activer quand les pages existent (US38/39, US41) -->
          <a class="item" routerLink="/employe/resultats" routerLinkActive="on">
          <span class="ic"><svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg></span>
          <span class="label">Mes résultats</span>
        </a>
        <!-- À activer quand la page existe (US41) -->
        <span class="item off" title="Bientôt disponible">
          <span class="ic"><svg viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg></span>
          <span class="label">Mes simulations</span>
        </span>
      <a class="item plain" routerLink="/employe/profile" routerLinkActive="on">
        <span class="ic">
          <svg viewBox="0 0 24 24">
            <circle cx="10" cy="8" r="4"/>
            <path d="M3 21c0-3.5 3-6 7-6"/>
            <circle cx="18" cy="18" r="2"/>
            <path d="M18 13.5v1.2M18 21.3v1.2M13.5 18h1.2M21.3 18h1.2M14.8 14.8l.9.9M20.3 20.3l.9.9M21.2 14.8l-.9.9M15.7 20.3l-.9.9"/>
          </svg>
        </span>
        <span class="label">Mon compte</span>
      </a>
        <div class="spacer"></div>

        <span class="item user" title="Mon profil (bientôt)">
          <span class="ic avatar"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg></span>
          <span class="label user-text"><strong>Employé</strong><small>Espace personnel</small></span>
        </span>
        <button class="item" (click)="logout()" aria-label="Se déconnecter">
          <span class="ic"><svg viewBox="0 0 24 24"><path d="M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9"/></svg></span>
          <span class="label">Se déconnecter</span>
        </button>
      </nav>

      <!-- Voile flou affiché quand la barre est ouverte (frère direct de .rail) -->
      <div class="scrim" aria-hidden="true"></div>

      <main class="content"><router-outlet /></main>
    </div>
  `,
  styles: `
    :host { display: block; min-height: 100vh; }
    .shell { min-height: 100vh;
      background:
        radial-gradient(circle at 15% 0%, #e9f3ea 0, transparent 38%),
        radial-gradient(circle at 100% 85%, #ffeec8 0, transparent 35%),
        #fff7f1; }

    /* Barre : étroite par défaut, s'étend au survol ou au focus clavier */
    .rail { position: fixed; inset: 0 auto 0 0; width: 60px; z-index: 30;
      display: flex; flex-direction: column; gap: 6px; padding: 18px 10px;
      background: #f8ece0; overflow: hidden; font-family: system-ui, sans-serif;
      transition: width .22s ease, box-shadow .22s ease; }
    .rail:hover, .rail:has(:focus-visible) { width: 220px; box-shadow: 8px 0 40px rgba(15, 61, 62, .18); }

    .scrim { position: fixed; inset: 0; z-index: 20; pointer-events: none; opacity: 0;
      background: rgba(15, 61, 62, .35); backdrop-filter: blur(6px);
      transition: opacity .22s ease; }
    .rail:hover ~ .scrim, .rail:has(:focus-visible) ~ .scrim { opacity: 1; }

    .label { white-space: nowrap; opacity: 0; transition: opacity .15s ease; }
    .rail:hover .label, .rail:has(:focus-visible) .label { opacity: 1; }

    .brand { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
    .logo { width: 40px; height: 40px; flex: none; border-radius: 50%; display: grid; place-items: center;
      background: #ff6b4a; color: #fff; font: 700 13px system-ui; }
    .brand-text, .user-text { display: flex; flex-direction: column; line-height: 1.2; }
    .brand-text strong { font-size: 1.15rem; color: #0f3d3e; }
    small { font-size: .78rem; color: #6b655c; }

    .item { display: flex; align-items: center; gap: 14px; width: 100%; height: 44px;
      border: 0; background: none; padding: 0; cursor: pointer; text-align: left;
      color: #1f1b16; font: 500 .95rem system-ui, sans-serif; text-decoration: none; }
    .ic { width: 40px; height: 40px; flex: none; border-radius: 50%;
      display: grid; place-items: center; color: #6b655c; transition: background .15s; }
    .ic svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8;
      stroke-linecap: round; stroke-linejoin: round; }
    .item:hover:not(.off):not(.user) .ic { background: #fff; color: #1f1b16; }
    .item.on .ic { background: #ff6b4a; color: #fff; }
    .item:focus-visible { outline: 2px solid #0f3d3e; outline-offset: 2px; border-radius: 999px; }
    .item.off { color: #a8a198; cursor: not-allowed; }
    .item.off .ic { color: #b8b1a6; }
    .user { cursor: default; height: 48px; }
    .avatar { background: #0f3d3e; color: #fff; }
    .user-text strong { font-size: .95rem; }
    .spacer { flex: 1; }

    .content { margin-left: 60px; padding: 40px 48px; max-width: 1100px; }

    /* Mobile : barre fixe en bas, pas d'extension au survol */
    @media (max-width: 640px) {
      .rail, .rail:hover, .rail:has(:focus-visible) { inset: auto 0 0 0; width: 100%; height: 60px;
        flex-direction: row; justify-content: space-around; align-items: center;
        gap: 0; padding: 0 8px; box-shadow: none; border-top: 1px solid #eadfd1; }
      .brand, .spacer, .label { display: none; }
      .item { width: auto; gap: 0; height: 40px; }
      .scrim { display: none; }
      .content { margin-left: 0; padding: 24px 18px 84px; }
    }
  `,
})
export class EmployeeLayout {
  private auth = inject(AuthService);
  private router = inject(Router);

  logout() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}