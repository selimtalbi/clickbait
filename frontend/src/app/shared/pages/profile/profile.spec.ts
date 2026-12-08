import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ProfilComponent } from './profile';

const PROFIL = { id: 1, prenom: 'Jasser', nom: 'Salhi', email: 'jasser@acme.tn', role: 'EMPLOYE', mdpTemporaire: false, departement: 'Finance' };

describe('ProfilComponent (US03)', () => {
  let fixture: ComponentFixture<ProfilComponent>;
  let http: HttpTestingController;
  let el: HTMLElement;

  const ME = 'http://localhost:3000/api/auth/me';
  const PUT = 'http://localhost:3000/api/auth/profil';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProfilComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProfilComponent);
    el = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(ME).flush(PROFIL);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const saisir = (id: string, valeur: string) => {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valeur;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  };
  const ouvrirEdition = () => {
    el.querySelector<HTMLButtonElement>('.btn--large')!.click();
    fixture.detectChanges();
  };

  it('affiche prénom, nom, email, département et rôle', () => {
    const texte = el.textContent ?? '';
    for (const v of ['Jasser', 'Salhi', 'jasser@acme.tn', 'Finance', 'Employé']) expect(texte).toContain(v);
  });

  it('affiche « Non affecté » sans département', async () => {
    fixture.componentInstance.user.set({ ...PROFIL, departement: null });
    fixture.detectChanges();
    expect(el.textContent).toContain('Non affecté');
  });

  it('seuls prénom, nom et email sont éditables', () => {
    ouvrirEdition();
    const ids = Array.from(el.querySelectorAll('form input')).map((i) => i.id);
    expect(ids).toEqual(['prenom', 'nom', 'email']);
    expect(el.textContent).toContain('Finance'); // département toujours affiché, en lecture seule
  });

  it('refuse un email invalide sans appeler le serveur et affiche un message explicite', () => {
    ouvrirEdition();
    saisir('email', 'pas-un-email');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    http.expectNone(PUT);
    expect(el.textContent).toContain("L'adresse e-mail n'est pas valide.");
  });

  it('refuse un nom vide (espaces seuls)', () => {
    ouvrirEdition();
    saisir('nom', '   ');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    http.expectNone(PUT);
    expect(el.textContent).toContain('Le nom est obligatoire.');
  });

  it('enregistre et affiche immédiatement les nouvelles valeurs', () => {
    ouvrirEdition();
    saisir('prenom', '  Jasser ');
    saisir('nom', 'Salhi-Ben');
    saisir('email', 'j.salhi@acme.tn');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    const req = http.expectOne(PUT);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ prenom: 'Jasser', nom: 'Salhi-Ben', email: 'j.salhi@acme.tn' });
    req.flush({ ...PROFIL, nom: 'Salhi-Ben', email: 'j.salhi@acme.tn' });
    fixture.detectChanges();
    expect(el.querySelector('form')).toBeNull();
    expect(el.textContent).toContain('Salhi-Ben');
    expect(el.textContent).toContain('j.salhi@acme.tn');
    expect(el.textContent).toContain('mises à jour');
  });

  it('affiche le message du serveur si l’email est déjà utilisé et reste en édition', () => {
    ouvrirEdition();
    saisir('email', 'anas@acme.tn');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectOne(PUT).flush({ message: 'Cette adresse e-mail est déjà utilisée' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(el.textContent).toContain('Cette adresse e-mail est déjà utilisée');
    expect(el.querySelector('form')).not.toBeNull();
  });

  it('Annuler referme le formulaire sans appel réseau', () => {
    ouvrirEdition();
    el.querySelector<HTMLButtonElement>('.btn--doux')!.click();
    fixture.detectChanges();
    expect(el.querySelector('form')).toBeNull();
    http.expectNone(PUT);
  });
});
