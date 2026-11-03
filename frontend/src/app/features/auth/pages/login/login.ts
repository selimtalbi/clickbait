import { NgIf } from '@angular/common';
import { Component,inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth';

@Component({
  imports: [ReactiveFormsModule,NgIf],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  error = 'Please fill in all required fields correctly.'
  constructor(private authService : AuthService){}
  private fb = inject(FormBuilder);

  loginForm = this.fb.group({
    email:['',[Validators.required,Validators.pattern(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)]],
    password:['',[Validators.required]]
  });

  onSubmit(){
    if (this.loginForm.valid){
      const email = this.loginForm.value.email!;
      const password = this.loginForm.value.password!;
      this.authService.login(email,password).subscribe({
        next:(res) => {
          console.log(res);
        },
        error:(err) => {
          this.error = 'Invalid Credentials';
        }
      })
    }
  }
}
