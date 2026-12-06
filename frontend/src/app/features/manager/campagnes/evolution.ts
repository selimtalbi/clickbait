import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CampagneEvolution, CampagneService } from './campagne.service';
@Component({ selector: 'app-evolution', imports: [DatePipe, RouterLink], templateUrl: './evolution.html', styleUrl: './evolution.css' })
export class Evolution implements OnInit {
 private readonly api=inject(CampagneService); readonly campagnes=signal<CampagneEvolution[]>([]); readonly chargement=signal(true); readonly erreur=signal('');
 ngOnInit(){this.charger()} charger(){this.chargement.set(true);this.erreur.set('');this.api.evolution().subscribe({next:x=>{this.campagnes.set(x);this.chargement.set(false)},error:e=>{this.erreur.set(e.error?.message??"Impossible de charger l'évolution.");this.chargement.set(false)}})}
 visibles(){const c=this.campagnes();return c.length>12?c.slice(-12):c}
 points(){const d=this.visibles();return d.map((c,i)=>c.tauxClic===null?null:{id:c.id,nom:c.nom,rate:c.tauxClic,x:this.x(i),y:this.y(c.tauxClic)}).filter((p):p is NonNullable<typeof p>=>p!==null)}
 path(){return this.points().map((p,i)=>`${i?"L":"M"} ${p.x} ${p.y}`).join(' ')}
 x(i:number){const n=this.visibles().length;return n<2?72:72+i*760/(n-1)} y(v:number){return 278-v*2.3} libelle(n:string){return n.length>13?n.slice(0,12)+'\u2026':n}
}
