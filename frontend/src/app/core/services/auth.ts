import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
    url = 'http://localhost:3000/api/auth/login'
    constructor(private http : HttpClient){}
    login(email : string,password : string){
        return this.http.post<{token: string, role: string}>(this.url,{email,password});
    }
    logout(){}
    saveToken(token : string){
        localStorage.setItem('token',token)
    }
    getToken(){
        return localStorage.getItem('token')
    }
    removeToken(){
        localStorage.removeItem('token')
    }
    saveRole(){}
    getRole(){}
    isAuthenticated(){}
    hasRole(){}
    getCurrentUser(){}
}
