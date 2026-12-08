import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface TokenPayload {
  id: number;
  role: string;
  entrepriseId: number | null;
  exp: number;
}

export interface ProfilUtilisateur {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  role: string;
  mdpTemporaire: boolean;
  departement: string | null; // nom du département, null si non affecté
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
    url = 'http://localhost:3000/api/auth'
    constructor(private http : HttpClient){}
    login(email : string , password : string){
        return this.http.post<{token: string, role: string}>(this.url + '/login',{email,password});
    }
    logout(){
        localStorage.removeItem('token');
    }
    saveToken(token : string){
        localStorage.setItem('token',token)
    }
    getToken(){
        return localStorage.getItem('token')
    }
    getCurrentUser(){
        const t = this.getToken();
        if (!t) return null;
        try {
        const base64 = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload : TokenPayload  = JSON.parse(atob(base64));
        return payload.exp * 1000 > Date.now() ? payload : null;
        } catch {
        return null;
        }
    }
    profil() {
    return this.http.get<ProfilUtilisateur>(`${this.url}/me`);
    }
    // US03 : modifier nom, prénom et email
    modifierProfil(data: { prenom: string; nom: string; email: string }) {
    return this.http.put<ProfilUtilisateur>(`${this.url}/profil`, data);
    }
    getRole() {
        return this.getCurrentUser()?.role ?? null;
    }

    isAuthenticated() {
        return this.getCurrentUser() !== null;
    }
    hasRole(...roles: string[]) {
        const role = this.getRole();
        return role !== null && roles.includes(role);
    }
    changerMotDePasse(data: { ancienMotDePasse: string; nouveauMotDePasse: string; confirmation: string }) {
    return this.http.put<{ message: string }>(`${this.url}/mot-de-passe`, data);
    }
    homeFor(role: string): string {
    return ({ 
      ADMIN: '/admin/entreprises', 
      MANAGER: '/manager', 
      EMPLOYE: '/employe' 
    } as Record<string, string>)[role] ?? '/login';
}
}
