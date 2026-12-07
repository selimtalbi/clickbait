import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Completion } from './completion';

const API = 'http://localhost:3000/api/completion';
const DEPS = 'http://localhost:3000/api/departements';
const RESUME = {
  departement: null, totalEmployes: 3,
  cours: [
    { id: 1, titre: 'Phishing', nombreSections: 2, totalEmployes: 3, termines: 1, taux: 33.3 },
    { id: 2, titre: 'Mots de passe', nombreSections: 1, totalEmployes: 3, termines: 3, taux: 100 },
  ],
  global: { termines: 4, possibles: 6, taux: 66.7 },
};

describe('Completion (US43)', () => {
  let fixture: ComponentFixture<Completion>;
  let http: HttpTestingController;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Completion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Completion);
    el = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(DEPS).flush([{ id: 1, nom: 'Finance', nombreEmployes: 2 }, { id: 2, nom: 'RH', nombreEmployes: 1 }]);
    http.expectOne((r) => r.url === API && !r.params.has('departementId')).flush(RESUME);
    await fixture.whenStable();
    fixture.detectChanges();
  });
  afterEach(() => http.verify());

  it('affiche le taux par cours et le taux global', () => {
    const t = el.textContent ?? '';
    expect(t).toContain('Phishing');
    expect(t).toContain('33,3 %');
    expect(t).toContain('100,0 %');
    expect(t).toContain('66,7 %');
    expect(t).toContain('1 sur 3 employé(s) ont terminé');
  });

  it('le filtre par département recharge avec departementId, la réinitialisation l’enlève', async () => {
    const select = el.querySelector<HTMLSelectElement>('#dep')!;
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    http.expectOne((r) => r.url === API && r.params.get('departementId') === '2').flush({ ...RESUME, departement: { id: 2, nom: 'RH' }, totalEmployes: 1 });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('dans RH');
    el.querySelector<HTMLButtonElement>('.reset')!.click();
    http.expectOne((r) => r.url === API && !r.params.has('departementId')).flush(RESUME);
  });

  it('« Qui n’a pas terminé ? » charge et affiche la liste des employés concernés', async () => {
    el.querySelector<HTMLButtonElement>('.voir')!.click();
    http.expectOne(`${API}/cours/1/non-termines`).flush({
      cours: { id: 1, titre: 'Phishing' },
      employes: [{ id: 2, nom: 'Gharbi', prenom: 'Sara', email: 'sara@a.tn', departement: 'Finance', sectionsFaites: 1, sectionsTotal: 2 }],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Sara Gharbi');
    expect(el.textContent).toContain('1 / 2 sections');
  });

  it('le bouton est désactivé quand tout le monde a terminé le cours', () => {
    const boutons = el.querySelectorAll<HTMLButtonElement>('.voir');
    expect(boutons[0].disabled).toBe(false);
    expect(boutons[1].disabled).toBe(true);
  });
});
