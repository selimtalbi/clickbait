import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DepartementLite, Employe, EmployeCree, EmployesService } from './employes.service';

function buildPages(page: number, total: number): (number | '…')[] {
  const nums = [...new Set([1, total, page - 1, page, page + 1].filter((n) => n >= 1 && n <= total))].sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  nums.forEach((n, i) => { if (i && n - nums[i - 1] > 1) out.push('…'); out.push(n); });
  return out;
}

@Component({
  selector: 'app-employes',
  imports: [ReactiveFormsModule],
  templateUrl: './employes.html',
  styleUrl: './employes.css',
})
export class Employes implements OnInit {
  private service = inject(EmployesService);
  private fb = inject(FormBuilder);
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private dlgModif = viewChild.required<ElementRef<HTMLDialogElement>>('dlgModif');
  private dlgSuppr = viewChild.required<ElementRef<HTMLDialogElement>>('dlgSuppr');
  private minuteur?: ReturnType<typeof setTimeout>;

  employes = signal<Employe[]>([]);
  departements = signal<DepartementLite[]>([]);
  page = signal(1);
  totalPages = signal(1);
  total = signal(0);
  q = signal('');
  saisie = signal(''); // texte tapé dans la barre (q n'est mis à jour qu'après 300 ms)
  filtre = signal<number | 'none' | null>(null);
  chargement = signal(true);
  erreur = signal('');
  pages = computed(() => buildPages(this.page(), this.totalPages()));
  filtreActif = computed(() => this.q().trim() !== '' || this.filtre() !== null);

  form = this.fb.nonNullable.group({
    prenom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    departementId: [''],
  });
  envoi = signal(false);
  erreurForm = signal('');
  cree = signal<EmployeCree | null>(null);
  copie = signal(false);
  succes = signal('');

  // US17 : modification
  formModif = this.fb.nonNullable.group({
    prenom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    departementId: [''],
  });
  aModifier = signal<Employe | null>(null);
  envoiModif = signal(false);
  erreurModif = signal('');

  // US18 : suppression
  aSupprimer = signal<Employe | null>(null);
  envoiSuppr = signal(false);
  erreurSuppr = signal('');

  ngOnInit() {
    this.service.departements().subscribe({ next: (d) => this.departements.set(d), error: () => {} });
    this.charger(1);
  }

  charger(p: number) {
    if (p < 1 || p > this.totalPages()) return;
    this.chargement.set(true);
    this.erreur.set('');
    this.service.list(p, this.q(), this.filtre()).subscribe({
      next: (r) => {
        this.employes.set(r.data);
        this.page.set(r.page);
        this.totalPages.set(r.totalPages);
        this.total.set(r.total);
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreur.set(e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable. Vérifiez que Docker est lancé.' : 'Impossible de charger les employés.'));
        this.chargement.set(false);
      },
    });
  }

  aller(p: number | string) { if (typeof p === 'number') this.charger(p); }

  recherche(valeur: string) {
    this.saisie.set(valeur);
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => { this.q.set(valeur); this.revenirPage1(); }, 300);
  }

  choisirFiltre(f: number | 'none' | null) { this.filtre.set(f); this.revenirPage1(); }

  // US20 critère 4 : remet la recherche ET le filtre à zéro
  reinitialiser() {
    clearTimeout(this.minuteur);
    this.saisie.set('');
    this.q.set('');
    this.filtre.set(null);
    this.revenirPage1();
  }

  // totalPages peut être plus petit que la page demandée : on le remet à 1 avant de charger
  private revenirPage1() { this.totalPages.set(1); this.charger(1); }

  ouvrir() {
    this.cree.set(null);
    this.succes.set('');
    this.erreurForm.set('');
    this.form.reset({ prenom: '', nom: '', email: '', departementId: '' });
    this.dialog().nativeElement.showModal();
  }

  fermer() { this.dialog().nativeElement.close(); }

  ajouterUnAutre() { this.ouvrir(); }

  envoyer() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.envoi.set(true);
    this.erreurForm.set('');
    this.service.creer({
      prenom: v.prenom.trim(), nom: v.nom.trim(), email: v.email.trim(),
      departementId: v.departementId ? Number(v.departementId) : null,
    }).subscribe({
      next: (r) => {
        this.cree.set(r);
        this.envoi.set(false);
        this.reinitialiser(); // retour page 1, sans filtre : le nouvel employé est visible
      },
      error: (e: HttpErrorResponse) => {
        this.erreurForm.set(e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable.' : 'Une erreur est survenue.'));
        this.envoi.set(false);
      },
    });
  }

  async copier() {
    const r = this.cree();
    if (!r) return;
    try {
      await navigator.clipboard.writeText(r.motDePasseTemporaire);
      this.copie.set(true);
      setTimeout(() => this.copie.set(false), 2000);
    } catch { /* copie refusée : l'utilisateur copie à la main */ }
  }

  private msg(e: HttpErrorResponse) {
    return e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable. Vérifiez que Docker est lancé.' : `Une erreur est survenue (code ${e.status}).`);
  }

  // ---- US17 : modifier un employé ----
  ouvrirModif(e: Employe) {
    this.aModifier.set(e);
    this.erreurModif.set('');
    this.formModif.reset({ prenom: e.prenom, nom: e.nom, email: e.email, departementId: e.departementId ? String(e.departementId) : '' });
    this.dlgModif().nativeElement.showModal();
  }
  fermerModif() { this.dlgModif().nativeElement.close(); }

  enregistrerModif() {
    const cible = this.aModifier();
    if (!cible) return;
    if (this.formModif.invalid) { this.formModif.markAllAsTouched(); return; }
    const v = this.formModif.getRawValue();
    this.envoiModif.set(true);
    this.erreurModif.set('');
    this.service.modifier(cible.id, {
      prenom: v.prenom.trim(), nom: v.nom.trim(), email: v.email.trim(),
      departementId: v.departementId ? Number(v.departementId) : null,
    }).subscribe({
      next: (maj) => {
        this.succes.set(`Les informations de ${maj.prenom} ${maj.nom} ont été mises à jour.`); // critère 3
        this.envoiModif.set(false);
        this.fermerModif();
        this.charger(this.page()); // la liste est rafraîchie (le filtre peut exclure l'employé modifié)
      },
      error: (e: HttpErrorResponse) => { this.erreurModif.set(this.msg(e)); this.envoiModif.set(false); }, // ex. e-mail déjà utilisé
    });
  }

  // ---- US18 : supprimer un employé (avec confirmation) ----
  demanderSuppression(e: Employe) {
    this.aSupprimer.set(e);
    this.erreurSuppr.set('');
    this.dlgSuppr().nativeElement.showModal();
  }
  annulerSuppression() { this.dlgSuppr().nativeElement.close(); }

  confirmerSuppression() {
    const cible = this.aSupprimer();
    if (!cible) return;
    this.envoiSuppr.set(true);
    this.erreurSuppr.set('');
    this.service.supprimer(cible.id).subscribe({
      next: () => {
        this.succes.set(`${cible.prenom} ${cible.nom} a été supprimé(e).`);
        this.envoiSuppr.set(false);
        this.annulerSuppression();
        // dernière ligne d'une page > 1 supprimée : on recule d'une page
        const p = this.employes().length === 1 && this.page() > 1 ? this.page() - 1 : this.page();
        this.charger(p);
      },
      error: (e: HttpErrorResponse) => { this.erreurSuppr.set(this.msg(e)); this.envoiSuppr.set(false); },
    });
  }

  initiales(e: Employe) { return (e.prenom[0] + e.nom[0]).toUpperCase(); }
}