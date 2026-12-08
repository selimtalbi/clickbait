import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-employee-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  host: { '(document:keydown.escape)': 'fermer()' },
  template: `
    <div class="shell">
      <header class="topbar">
        <button
          type="button"
          class="menu-btn"
          [attr.aria-label]="ouvert() ? 'Fermer le menu' : 'Ouvrir le menu'"
          [attr.aria-expanded]="ouvert()"
          (click)="basculer()"
        >
          <span class="material-symbols-outlined">{{ ouvert() ? 'close' : 'menu' }}</span>
        </button>
        <img class="topbar-logo" src="favicon-180.png" alt="" />
        <span class="topbar-title">ClickBait</span>
      </header>

      <nav class="rail" [class.ouvert]="ouvert()" (click)="surClic($event)" aria-label="Navigation employé">
        <div class="brand">
          <img class="logo" src="favicon-180.png" alt="ClickBait" />
          <div class="label brand-text">
            <strong>ClickBait</strong>
            <small>Espace Employé</small>
          </div>
        </div>

        <a class="item" routerLink="/employe" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">
          <span class="ic"><span class="material-symbols-outlined">home</span></span>
          <span class="label">Tableau de bord</span>
        </a>
        <a class="item" routerLink="/employe/formations" routerLinkActive="on">
          <span class="ic"><span class="material-symbols-outlined">school</span></span>
          <span class="label">Formations</span>
        </a>
        <!-- À activer quand les pages existent (US38/39, US41) -->
          <a class="item" routerLink="/employe/resultats" routerLinkActive="on">
          <span class="ic"><span class="material-symbols-outlined">bar_chart</span></span>
          <span class="label">Mes résultats</span>
        </a>
        <!-- À activer quand la page existe (US41) -->
        <a class="item" routerLink="/employe/suivi" routerLinkActive="on">
          <span class="ic"><span class="material-symbols-outlined">send</span></span>
          <span class="label">Mes simulations</span>
        </a>
      <a class="item plain" routerLink="/employe/profile" routerLinkActive="on">
        <span class="ic"><span class="material-symbols-outlined">manage_accounts</span></span>
        <span class="label">Mon compte</span>
      </a>
        <div class="spacer"></div>

        <span class="item user" title="Mon profil (bientôt)">
          <span class="ic avatar"><span class="material-symbols-outlined">person</span></span>
          <span class="label user-text"><strong>Employé</strong><small>Espace personnel</small></span>
        </span>
        <button class="item" (click)="logout()" aria-label="Se déconnecter">
          <span class="ic"><span class="material-symbols-outlined">logout</span></span>
          <span class="label">Se déconnecter</span>
        </button>
      </nav>

      <!-- Voile flou affiché quand la barre est ouverte (frère direct de .rail) -->
      <div class="scrim" aria-hidden="true" (click)="fermer()"></div>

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
    .logo { width: 40px; height: 40px; flex: none; border-radius: 12px; object-fit: contain; }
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
    .ic .material-symbols-outlined { font-size: 22px; }
    .avatar .material-symbols-outlined { font-size: 18px; }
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

    /* Mobile, tablette et écrans tactiles : bouton ☰ en haut + barre latérale en tiroir.
       Au-dessus de 1024 px avec une souris, rien ne change (barre étroite au survol). */
    .topbar { display: none; }
    @media (max-width: 1023px), (hover: none) and (pointer: coarse) {
      .topbar { position: fixed; inset: 0 0 auto 0; z-index: 10; display: flex; align-items: center; gap: 10px;
        height: 56px; padding: 0 12px; background: #f8ece0; border-bottom: 1px solid #eadfd1; }
      .menu-btn { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%;
        background: #fff; color: #0f3d3e; cursor: pointer; }
      .menu-btn .material-symbols-outlined { font-size: 26px; }
      .topbar-logo { width: 32px; height: 32px; border-radius: 10px; object-fit: contain; }
      .topbar-title { font: 700 1.15rem system-ui, sans-serif; color: #0f3d3e; }

      /* la barre latérale devient un tiroir : cachée, elle glisse depuis la gauche, avec les libellés */
      .rail, .rail:hover, .rail:has(:focus-visible) { box-sizing: border-box; width: min(290px, 85vw); box-shadow: none;
        overflow-x: hidden; overflow-y: auto; transform: translateX(-100%); visibility: hidden;
        transition: transform .28s ease-out, visibility 0s linear .28s; }
      .rail.ouvert, .rail.ouvert:hover, .rail.ouvert:has(:focus-visible) { transform: translateX(0);
        visibility: visible; box-shadow: 12px 0 32px rgba(15, 61, 62, .2);
        transition: transform .28s ease-out, visibility 0s; }
      .rail .label { opacity: 1; }

      .rail:hover ~ .scrim, .rail:has(:focus-visible) ~ .scrim { opacity: 0; pointer-events: none; }
      .rail.ouvert ~ .scrim { opacity: 1; pointer-events: auto; }

      .content { margin-left: 0; padding: 80px 18px 28px; }
    }
    @media (min-width: 640px) and (max-width: 1023px) {
      .content { padding: 88px 28px 32px; }
    }
  `,
})
export class EmployeeLayout {
  private auth = inject(AuthService);
  private router = inject(Router);

  // Mobile et tablette : la barre latérale devient un tiroir ouvert par le bouton ☰
  ouvert = signal(false);

  basculer() {
    this.ouvert.update((v) => !v);
  }

  fermer() {
    this.ouvert.set(false);
  }

  // un clic sur un lien ou sur « Se déconnecter » referme le tiroir
  surClic(event: Event) {
    if ((event.target as HTMLElement).closest('a, button')) this.fermer();
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}