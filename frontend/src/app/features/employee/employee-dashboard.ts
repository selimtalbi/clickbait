import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth';
import { FormationService } from '../formation/formation.service';
import { SuiviService, RisquePersonnel } from '../employee/suivi/suivi.service';

interface CourseProgress { id: number; title: string; duration: string; progress: number; }
interface Simulation { campaign: string; date: string; clicked: boolean; }

@Component({
  selector: 'app-employee-dashboard',
  imports: [RouterLink],
  template: `
    <!-- En-tête : bleu pétrole du logo, bulles menthe, poisson ClickBait -->
    <section class="hero">
      <span class="bulle b1" aria-hidden="true"></span>
      <span class="bulle b2" aria-hidden="true"></span>
      <span class="bulle b3" aria-hidden="true"></span>

      <div class="hero-texte">
        <span class="eyebrow"><i></i> Espace Employé</span>
        <h1>
          <span class="leger">Bonjour</span>@if (prenom()) {<span class="leger">,</span> <span class="nom">{{ prenom() }}</span>}
        </h1>
        <p>Voici où vous en êtes dans votre sensibilisation à la cybersécurité.</p>
        <a class="cta" routerLink="/employe/formations">
          Continuer ma formation
          <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span>
        </a>
      </div>
      <img class="poisson" src="favicon-180.png" alt="" />
    </section>

    <!-- Indicateurs -->
    <section class="stats" aria-label="Mes indicateurs">
      <article class="stat">
        <div class="jauge" role="img"
             [attr.aria-label]="'Taux de réussite aux quiz : ' + (successRate() === null ? 'sans objet' : successRate() + ' pour cent')">
          <svg viewBox="0 0 80 80" aria-hidden="true">
            <circle class="piste" cx="40" cy="40" r="34" />
            <circle class="arc arc-menthe" cx="40" cy="40" r="34" [attr.stroke-dasharray]="dash(successRate() ?? 0)" />
          </svg>
          <span class="jauge-valeur" [class.compact]="(successRate() ?? 0) % 1 !== 0 || (successRate() ?? 0) >= 100">{{ successRate() === null ? 'S/O' : (successRate() ?? 0) + '%' }}</span>
        </div>
        <div class="stat-texte">
          <span class="label">Taux de réussite aux quiz</span>
          <small>Un quiz est réussi à partir de 70 %.</small>
        </div>
      </article>

      <article class="stat">
        <div class="jauge" role="img" [attr.aria-label]="'Score de risque : ' + (risque()?.score ?? 'sans objet') + ' sur 100'">
          <svg viewBox="0 0 80 80" aria-hidden="true">
            <circle class="piste" cx="40" cy="40" r="34" />
            <circle class="arc" [class.arc-menthe]="niveau === 'low'" [class.arc-jaune]="niveau === 'mid'"
                    [class.arc-corail]="niveau === 'high'" cx="40" cy="40" r="34" [attr.stroke-dasharray]="dash(riskScore)" />
          </svg>
          <span class="jauge-valeur">{{ risque()?.score ?? 'S/O' }}</span>
        </div>
        <div class="stat-texte">
          <span class="label">Score de risque</span>
          <span class="pill" [class.low]="risque()?.score != null && niveau === 'low'" [class.mid]="risque()?.score != null && niveau === 'mid'" [class.high]="risque()?.score != null && niveau === 'high'">
            {{ risque()?.score == null ? 'Pas encore de données' : 'Niveau ' + riskLevel.toLowerCase() }}
          </span>
        </div>
      </article>

      <article class="stat">
        <div class="pastille" aria-hidden="true"><span class="material-symbols-outlined">mark_email_unread</span></div>
        <div class="stat-texte">
          <span class="label">Simulations reçues</span>
          <strong class="grand">{{ simulations.length }}</strong>
          <small>{{ clickedCount }} clic(s) sur un lien suspect</small>
        </div>
      </article>
    </section>

    <!-- Formations -->
    <section class="bloc">
      <div class="head">
        <h2>Mes formations</h2>
        <a class="lien" routerLink="/employe/formations">Voir tous les cours
          <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></a>
      </div>
      @for (c of courses(); track c.id) {
        <a class="cours" [routerLink]="['/employe/formations', c.id]">
          <span class="icone" aria-hidden="true"><span class="material-symbols-outlined">school</span></span>
          <span class="cours-info">
            <strong>{{ c.title }}</strong>
            <small>{{ c.duration }}</small>
          </span>
          <span class="barre" role="progressbar" [attr.aria-label]="'Progression : ' + c.title"
                [attr.aria-valuenow]="c.progress" aria-valuemin="0" aria-valuemax="100">
            <span [style.width.%]="c.progress"></span>
          </span>
          <span class="pct">{{ c.progress }} %</span>
          <span class="material-symbols-outlined chevron" aria-hidden="true">chevron_right</span>
        </a>
      } @empty {
        <p class="vide">Aucun cours disponible pour le moment.</p>
      }
    </section>

    <!-- Simulations -->
    <section class="bloc">
      <div class="head"><h2>Mes dernières simulations</h2></div>
      @for (s of simulations; track $index) {
        <div class="sim">
          <span class="icone" [class.alerte]="s.clicked" [class.ok]="!s.clicked" aria-hidden="true">
            <span class="material-symbols-outlined">{{ s.clicked ? 'warning' : 'verified_user' }}</span>
          </span>
          <span class="cours-info">
            <strong>{{ s.campaign }}</strong>
            <small>{{ s.date }}</small>
          </span>
          <span class="pill" [class.high]="s.clicked" [class.low]="!s.clicked">
            {{ s.clicked ? 'Vous avez cliqué' : 'Bien vu, pas de clic' }}
          </span>
        </div>
      } @empty {
        <p class="vide">Vous n'avez pas encore reçu de simulation.</p>
      }
    </section>
  `,
  styles: `
    :host { display: block; color: var(--cb-text); font-family: var(--cb-font-body); }
    * { box-sizing: border-box; }
    h1, h2 { font-family: var(--cb-font-title); margin: 0; }
    small { color: var(--cb-text-soft); font-size: .8rem; }

    /* ---------- En-tête ---------- */
    .hero { position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between;
      gap: 24px; min-height: 230px; padding: 36px 44px; margin-bottom: 24px; border-radius: 32px; color: #fff;
      background: radial-gradient(circle at 88% 20%, rgba(189, 235, 211, .22) 0, transparent 42%),
                  linear-gradient(135deg, var(--cb-primary) 0%, var(--cb-primary-container) 100%);
      box-shadow: 0 14px 34px rgba(0, 52, 65, .22); }
    .hero-texte { position: relative; z-index: 1; max-width: 520px; }
    .eyebrow { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px;
      background: rgba(255, 255, 255, .12); font-size: 12px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; }
    .eyebrow i { width: 8px; height: 8px; border-radius: 50%; background: var(--cb-coral); }
    h1 { margin: 16px 0 10px; font-size: 2.8rem; line-height: 1.05; letter-spacing: -.02em; }
    .leger { font-weight: 400; }
    .nom { margin-left: .3em; font-weight: 800; color: var(--cb-yellow); }
    .hero p { margin: 0 0 22px; color: rgba(255, 255, 255, .82); line-height: 1.6; }
    .cta { display: inline-flex; align-items: center; gap: 8px; padding: 12px 22px; border-radius: 999px;
      background: var(--cb-coral); color: #fff; font-weight: 700; text-decoration: none;
      box-shadow: 0 6px 16px rgba(255, 107, 87, .38); transition: transform .15s, box-shadow .15s; }
    .cta:hover { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(255, 107, 87, .48); }
    .cta:focus-visible, .lien:focus-visible, .cours:focus-visible { outline: 3px solid var(--cb-yellow); outline-offset: 3px; }
    .cta .material-symbols-outlined { font-size: 20px; }
    .poisson { position: relative; z-index: 1; flex: none; width: 170px; height: 170px; object-fit: contain;
      filter: drop-shadow(0 12px 18px rgba(0, 0, 0, .25)); }
    .bulle { position: absolute; border-radius: 50%; background: rgba(189, 235, 211, .2); border: 1px solid rgba(189, 235, 211, .35); }
    .b1 { width: 90px; height: 90px; right: 34%; top: -30px; }
    .b2 { width: 46px; height: 46px; right: 22%; bottom: 26px; }
    .b3 { width: 22px; height: 22px; right: 40%; bottom: 60px; }

    /* ---------- Indicateurs ---------- */
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 18px; margin-bottom: 32px; }
    .stat { display: flex; align-items: center; gap: 18px; padding: 22px; border-radius: 28px;
      background: var(--cb-white); box-shadow: 0 6px 20px rgba(0, 52, 65, .08); }
    .stat-texte { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    .label { font-size: .85rem; font-weight: 700; color: var(--cb-primary); }
    .grand { font-family: var(--cb-font-title); font-size: 2rem; line-height: 1; color: var(--cb-primary); }
    .jauge { position: relative; flex: none; width: 86px; height: 86px; }
    .jauge svg { width: 100%; height: 100%; transform: rotate(-90deg); }
    .piste, .arc { fill: none; stroke-width: 9; }
    .piste { stroke: var(--cb-surface-high); }
    .arc { stroke-linecap: round; transition: stroke-dasharray .8s ease; }
    .arc-menthe { stroke: #3f9f78; }
    .arc-jaune { stroke: var(--cb-yellow); }
    .arc-corail { stroke: var(--cb-coral); }
    .jauge-valeur { position: absolute; inset: 0; display: grid; place-items: center;
      font-family: var(--cb-font-title); font-size: 1.3rem; font-weight: 800; color: var(--cb-primary); }
    .jauge-valeur.compact { font-size: .98rem; }
    .pastille { flex: none; display: grid; place-items: center; width: 86px; height: 86px; border-radius: 28px;
      background: var(--cb-coral-soft); color: var(--cb-coral-strong); }
    .pastille .material-symbols-outlined { font-size: 38px; }
    .pill { align-self: flex-start; padding: 4px 12px; border-radius: 999px; font-size: .78rem; font-weight: 700;
      background: var(--cb-surface-high); color: var(--cb-text-soft); white-space: nowrap; }
    .sim .pill { align-self: center; }
    .pill.low { background: var(--cb-mint); color: #1b6b45; }
    .pill.mid { background: #fff0c9; color: #7a5600; }
    .pill.high { background: var(--cb-coral-soft); color: var(--cb-coral-strong); }

    /* ---------- Blocs ---------- */
    .bloc { margin-bottom: 28px; padding: 24px; border-radius: 28px; background: var(--cb-white);
      box-shadow: 0 6px 20px rgba(0, 52, 65, .08); }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .head h2 { font-size: 1.3rem; color: var(--cb-primary); }
    .lien { display: inline-flex; align-items: center; gap: 4px; color: var(--cb-coral-strong); font-weight: 700;
      font-size: .9rem; text-decoration: none; border-radius: 8px; }
    .lien:hover { text-decoration: underline; }
    .lien .material-symbols-outlined { font-size: 18px; }

    .cours, .sim { display: flex; align-items: center; gap: 16px; padding: 14px 12px; border-radius: 20px;
      color: inherit; text-decoration: none; transition: background .15s; }
    .cours + .cours, .sim + .sim { margin-top: 4px; }
    .cours:hover { background: var(--cb-surface); }
    .icone { flex: none; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 16px;
      background: var(--cb-surface-container); color: var(--cb-primary); }
    .icone.alerte { background: var(--cb-coral-soft); color: var(--cb-coral-strong); }
    .icone.ok { background: var(--cb-mint); color: #1b6b45; }
    .cours-info { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
    .cours-info strong { font-size: .98rem; color: var(--cb-primary); }
    .barre { flex: 0 0 34%; height: 10px; border-radius: 999px; background: var(--cb-surface-high); overflow: hidden; }
    .barre span { display: block; height: 100%; border-radius: 999px; transition: width .6s ease;
      background: linear-gradient(90deg, var(--cb-coral), var(--cb-yellow)); }
    .pct { flex: none; width: 44px; text-align: right; font-weight: 800; color: var(--cb-primary); font-size: .9rem; }
    .chevron { flex: none; color: var(--cb-text-soft); }
    .vide { margin: 0; padding: 16px 4px; color: var(--cb-text-soft); }

    @media (prefers-reduced-motion: no-preference) {
      .poisson { animation: flotte 4.5s ease-in-out infinite; }
      .stat, .bloc, .hero { animation: monte .5s ease both; }
      .stat:nth-child(2) { animation-delay: .06s; } .stat:nth-child(3) { animation-delay: .12s; }
    }
    @keyframes flotte { 50% { transform: translateY(-9px) rotate(-2deg); } }
    @keyframes monte { from { opacity: 0; transform: translateY(10px); } }

    @media (max-width: 760px) {
      .hero { padding: 28px 24px; min-height: 0; }
      .poisson { position: absolute; right: -14px; bottom: -10px; width: 110px; height: 110px; opacity: .9; }
      h1 { font-size: 2.1rem; }
      .hero-texte { max-width: 80%; }
      .cours { flex-wrap: wrap; }
      .barre { flex: 1 1 100%; order: 5; }
      .chevron { display: none; }
    }
  `,
})
export class EmployeeDashboard implements OnInit {
  private formation = inject(FormationService);
  private auth = inject(AuthService);
  private suivi = inject(SuiviService);

  prenom = signal('');
  // US36 : progression réelle par cours ; US40 : taux de réussite réel (null = « S/O »).
  courses = signal<CourseProgress[]>([]);
  successRate = signal<number | null>(null);

  // US41 + US42 : simulations et score de risque réels (recalculés par le serveur à chaque ouverture).
  private simulationsSig = signal<Simulation[]>([]);
  readonly risque = signal<RisquePersonnel | null>(null);
  get simulations() { return this.simulationsSig(); }

  // Jauge circulaire : circonférence du cercle de rayon 34
  private readonly circonference = 2 * Math.PI * 34;

  ngOnInit() {
    this.auth.profil().subscribe({ next: (p) => this.prenom.set(p.prenom) });
    this.formation.listerCours().subscribe({
      next: (list) =>
        this.courses.set(
          list.map((c) => ({ id: c.id, title: c.titre, duration: `${c.duree} min`, progress: c.progression.pourcentage })),
        ),
    });
    this.formation.statistiques().subscribe({ next: (st) => this.successRate.set(st.tauxReussite) });
    this.suivi.risque().subscribe({ next: (r) => this.risque.set(r) });
    this.suivi.simulations().subscribe({
      next: (list) =>
        this.simulationsSig.set(
          list.slice(0, 5).map((s) => ({
            campaign: s.campagne,
            date: new Date(s.dateReception).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }),
            clicked: s.clique,
          })),
        ),
    });
  }

  dash(pourcentage: number) {
    const v = Math.max(0, Math.min(100, pourcentage));
    return `${(v / 100) * this.circonference} ${this.circonference}`;
  }

  get clickedCount() { return this.simulations.filter(s => s.clicked).length; }
  get riskScore() { return this.risque()?.score ?? 0; }
  get riskLevel() { return this.riskScore < 34 ? 'Faible' : this.riskScore < 67 ? 'Moyen' : 'Élevé'; }
  get niveau(): 'low' | 'mid' | 'high' { return this.riskScore < 34 ? 'low' : this.riskScore < 67 ? 'mid' : 'high'; }
}
