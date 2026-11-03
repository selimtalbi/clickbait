import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
    url = 'http://localhost:3000/api/auth/login'
    constructor(private http : HttpClient){}
    login(email : string,password : string){
        return this.http.post(this.url,{email,password});
    }
    logout(){}
    saveToken(){}
    getToken(){}
    removeToken(){}
    saveRole(){}
    getRole(){}
    isAuthenticated(){}
    hasRole(){}
    getCurrentUser(){}
}
