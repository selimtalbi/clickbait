import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth';
import { Manager, ManagerCree, ManagersService } from './managers.service';

@Component({
  selector: 'app-managers',
  imports: [ReactiveFormsModule],
  templateUrl: './managers.html',
  styleUrl: './managers.css', // copie de employes.css
})
export class Managers implements OnInit {
  private service = inject(ManagersService);
  private fb = inject(FormBuilder);
  private dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  private dlgSuppr = viewChild.required<ElementRef<HTMLDialogElement>>('dlgSuppr');

  monId = inject(AuthService).getCurrentUser()?.id;
  managers = signal<Manager[]>([]);
  chargement = signal(true);
  erreur = signal('');
  succes = signal('');

  form = this.fb.nonNullable.group({
    prenom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
  });
  envoi = signal(false);
  erreurForm = signal('');
  cree = signal<ManagerCree | null>(null);
  copie = signal(false);
  aSupprimer = signal<Manager | null>(null);
  erreurSuppr = signal('');

  ngOnInit() { this.charger(); }

  private msg(e: HttpErrorResponse) {
    return e.error?.message ?? (e.status === 0 ? 'Le serveur est injoignable.' : 'Une erreur est survenue.');
  }

  charger() {
    this.chargement.set(true);
    this.service.list().subscribe({
      next: (m) => { this.managers.set(m); this.chargement.set(false); },
      error: (e: HttpErrorResponse) => { this.erreur.set(this.msg(e)); this.chargement.set(false); },
    });
  }

  ouvrir() {
    this.cree.set(null); this.erreurForm.set('');
    this.form.reset({ prenom: '', nom: '', email: '' });
    this.dlg().nativeElement.showModal();
  }
  fermer() { this.dlg().nativeElement.close(); }

  envoyer() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.envoi.set(true); this.erreurForm.set('');
    this.service.creer({ prenom: v.prenom.trim(), nom: v.nom.trim(), email: v.email.trim() }).subscribe({
      next: (r) => { this.cree.set(r); this.envoi.set(false); this.charger(); },
      error: (e: HttpErrorResponse) => { this.erreurForm.set(this.msg(e)); this.envoi.set(false); },
    });
  }

  async copier() {
    const r = this.cree(); if (!r) return;
    try {
      await navigator.clipboard.writeText(r.motDePasseTemporaire);
      this.copie.set(true); setTimeout(() => this.copie.set(false), 2000);
    } catch { /* copie manuelle */ }
  }

  // US10 : confirmation avant suppression
  demanderSuppression(m: Manager) {
    this.aSupprimer.set(m); this.erreurSuppr.set('');
    this.dlgSuppr().nativeElement.showModal();
  }
  annulerSuppression() { this.dlgSuppr().nativeElement.close(); }
  confirmerSuppression() {
    const m = this.aSupprimer(); if (!m) return;
    this.service.supprimer(m.id).subscribe({
      next: () => { this.dlgSuppr().nativeElement.close(); this.succes.set('Manager supprimé.'); this.charger(); },
      error: (e: HttpErrorResponse) => this.erreurSuppr.set(this.msg(e)), // ex. dernier manager
    });
  }
}