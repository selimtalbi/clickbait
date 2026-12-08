import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MonSuivi } from './mon-suivi';

const BASE = 'http://localhost:3000/api/suivi';
const FORMULE = { poids: { simulations: 70, quiz: 30 }, seuils: { moyen: 34, eleve: 67 }, description: 'Score de 0 à 100 (poids 70 % / 30 %).' };
const RISQUE = { score: 50, niveau: 'MOYEN', simulations: { recus: 2, cliques: 1, tauxClic: 50 }, quiz: { passes: 2, reussis: 1, tauxReussite: 50 }, formule: FORMULE };
const SIMS = [
  { id: 2, campagne: 'Faux colis', dateReception: '2026-11-12T09:00:00.000Z', clique: true, dateClic: '2026-11-12T09:05:00.000Z' },
  { id: 1, campagne: 'Faux support IT', dateReception: '2026-11-05T09:00:00.000Z', clique: false, dateClic: null },
];

describe('MonSuivi (US41, US42)', () => {
  let fixture: ComponentFixture<MonSuivi>;
  let http: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MonSuivi],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MonSuivi);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });
  afterEach(() => http.verify());

  const repondre = async (risque: object, sims: object[]) => {
    http.expectOne(`${BASE}/risque`).flush(risque);
    http.expectOne(`${BASE}/simulations`).flush(sims);
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('affiche le score, le niveau, la formule et l’historique dans l’ordre reçu', async () => {
    await repondre(RISQUE, SIMS);
    expect(el.querySelector('[data-testid="score"]')?.textContent).toContain('50');
    expect(el.textContent).toContain('Risque moyen');
    expect(el.textContent).toContain('Comment ce score est-il calculé ?');
    expect(el.textContent).toContain('poids 70 %');
    const noms = Array.from(el.querySelectorAll('.sim strong')).map((n) => n.textContent?.trim());
    expect(noms).toEqual(['Faux colis', 'Faux support IT']);
    expect(el.textContent).toContain('Vous avez cliqué');
    expect(el.textContent).toContain('Bien vu, pas de clic');
  });

  it('sans donnée : message explicite et pas de faux score', async () => {
    await repondre({ ...RISQUE, score: null, niveau: null, simulations: { recus: 0, cliques: 0, tauxClic: null }, quiz: { passes: 0, reussis: 0, tauxReussite: null } }, []);
    expect(el.querySelector('[data-testid="score"]')).toBeNull();
    expect(el.textContent).toContain('Pas encore de score');
    expect(el.textContent).toContain("Vous n'avez pas encore reçu de simulation.");
    expect(el.textContent).toContain('S/O');
  });

  it('erreur serveur : message et bouton Réessayer qui relance les deux appels', async () => {
    http.expectOne(`${BASE}/risque`).flush({ message: 'Erreur serveur' }, { status: 500, statusText: 'Server Error' });
    http.match(`${BASE}/simulations`).forEach((r) => r.cancelled || r.flush([]));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Erreur serveur');
    el.querySelector<HTMLButtonElement>('.lien')!.click();
    await repondre(RISQUE, SIMS);
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });
});
