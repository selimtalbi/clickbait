import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Courses } from './courses';

const URL = 'http://localhost:3000/api/formation/cours';
const COURS = [
  { id: 1, titre: 'Reconnaître un email de phishing', duree: 10, description: 'Repérer les indices.', progression: { terminees: 0, total: 3, pourcentage: 0 } },
  { id: 2, titre: 'Comprendre le phishing', duree: 15, description: 'Formes et cibles.', progression: { terminees: 0, total: 3, pourcentage: 0 } },
  { id: 3, titre: 'Se protéger contre le phishing', duree: 20, description: 'Bons réflexes.', progression: { terminees: 0, total: 3, pourcentage: 0 } },
];

describe('Courses', () => {
  let fixture: ComponentFixture<Courses>;
  let http: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Courses],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Courses);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });
  afterEach(() => http.verify());

  it('affiche un squelette pendant le chargement', () => {
    expect(el.querySelector('[aria-busy="true"]')).not.toBeNull();
    http.expectOne(URL).flush([]);
  });

  it('affiche les cours dans l’ordre avec numéro, durée, résumé et lien vers le cours', async () => {
    http.expectOne(URL).flush(COURS);
    await fixture.whenStable();
    fixture.detectChanges();
    const cartes = Array.from(el.querySelectorAll<HTMLAnchorElement>('a.carte'));
    expect(cartes.length).toBe(3);
    expect(cartes[0].getAttribute('href')).toBe('/employe/formations/1');
    expect(Array.from(el.querySelectorAll('.pastille')).map((p) => p.textContent?.trim())).toEqual(['1', '2', '3']);
    expect(el.textContent).toContain('45 min au total');
    expect(el.textContent).toContain('Commencer');
    expect(el.textContent).toContain('Se protéger contre le phishing');
    expect(el.querySelector('.badge-fini')).toBeNull();
    expect(el.textContent).toContain('0 / 3 terminé(s)');
  });

  it('indique « Terminé » sur un cours dont toutes les sections sont terminées', async () => {
    const cours = [{ ...COURS[0], progression: { terminees: 3, total: 3, pourcentage: 100 } }, COURS[1], COURS[2]];
    http.expectOne(URL).flush(cours);
    await fixture.whenStable();
    fixture.detectChanges();
    const badges = el.querySelectorAll('.badge-fini');
    expect(badges.length).toBe(1);
    expect(badges[0].textContent).toContain('Terminé');
    expect(el.querySelectorAll('.etape.fini').length).toBe(1);
    expect(el.textContent).toContain('1 / 3 terminé(s)');
    expect(el.textContent).toContain('Revoir');
  });

  it('message clair si aucun cours', async () => {
    http.expectOne(URL).flush([]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Aucun cours disponible');
    expect(el.querySelector('.resume')).toBeNull();
  });

  it('erreur : message et bouton Réessayer qui relance la requête', async () => {
    http.expectOne(URL).flush({ message: 'Erreur serveur' }, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Erreur serveur');
    el.querySelector<HTMLButtonElement>('.reessayer')!.click();
    http.expectOne(URL).flush(COURS);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelectorAll('a.carte').length).toBe(3);
  });
});
