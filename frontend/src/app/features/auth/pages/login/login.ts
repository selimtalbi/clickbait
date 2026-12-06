import { NgIf } from '@angular/common';
import { Component,inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth';
import { ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';


@Component({
  imports: [ReactiveFormsModule,NgIf],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  error = 'Invalid Credentials';
  invalide = false
  voirMdp = false;
  constructor(private authService : AuthService,private cdr : ChangeDetectorRef){}
  private fb = inject(FormBuilder);
  private router = inject(Router);
  loginForm = this.fb.group({
    email:['',[Validators.required,Validators.pattern(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)]],
    password:['',[Validators.required]]
  });

  basculerMdp() {
  this.voirMdp = !this.voirMdp;
  }
  onSubmit(){
    if (this.loginForm.valid){
      const email = this.loginForm.value.email!;
      const password = this.loginForm.value.password!;
      this.authService.login(email,password).subscribe({
        next:(res) => {
          this.invalide = false;
          this.cdr.detectChanges();// Force Angular UI refresh after HTTP error
          this.authService.saveToken(res.token);
          this.router.navigate([this.authService.homeFor(res.role)]);
        },
        error:(err) => {
          this.error = err.status === 403 && err.error?.message
            ? err.error.message
            : 'Invalid Credentials';
          this.invalide = true ;
          this.cdr.detectChanges();// Force Angular UI refresh after HTTP error
        }
      })
    }
  }
}
