import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { InputsModule } from '@progress/kendo-angular-inputs';
import { ButtonsModule } from '@progress/kendo-angular-buttons';
import { LabelComponent } from '@progress/kendo-angular-label';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LoginServices } from './service/login-services.services';
import { I_LoginRequest } from './service/login-services.services';
import { environment } from '../../services/environment';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, InputsModule, ButtonsModule, LabelComponent],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  _Loading = false;
  _ErrorMessage: string = '';

  _LoginForm!: FormGroup;
  _RegisterNewUserForm!: FormGroup;

  _IsRegisteringNewUser: Boolean = false;

  constructor(
    private fb: FormBuilder,
    private loginServices: LoginServices,
    private router: Router,
  ) {
    this.initForm();
  }

  ngOnInit() {
    this.loginServices.logout();
  }

  initForm(): void {
    this._LoginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', Validators.required],
    });

    this._RegisterNewUserForm = this.fb.group({
      newUsername: ['', [Validators.required]],
      newPassword: ['', [Validators.required]],
      confirmNewPassword: ['', [Validators.required]],
    });
  }

  // Login form submission handler
  onSubmit() {
    if (this._LoginForm.invalid) {
      this._ErrorMessage = 'Please fill in all required fields.';
      return;
    }

    this._Loading = true;
    this._ErrorMessage = '';

    const { username, password } = this._LoginForm.value;
    this._Loading = false;
    this.loginServices.login({ _username: username, _password: password }).subscribe({
      next: (res) => {
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this._Loading = false;
        const backendMessage = err?.error?.error;
        if (err.status === 401) {
          console.error(err);
          this._ErrorMessage = backendMessage;
          return;
        }
        this._ErrorMessage = backendMessage;
      },
    });
  }

  showLogin(): void {
    this._IsRegisteringNewUser = false;
    this._ErrorMessage = '';
    this._RegisterNewUserForm.reset();
  }

  showRegister(): void {
    this._IsRegisteringNewUser = true;
    this._ErrorMessage = '';
    this._LoginForm.reset();
  }

  loginAsGuest() {
    this.loginServices.loginAsGuest().subscribe(() => this.router.navigate(['/dashboard']));
  }

  registerNewUser() {
    if (this._RegisterNewUserForm.invalid) {
      this._ErrorMessage = 'Please fill in all required fields.';
      return;
    }

    this._Loading = true;
    this._ErrorMessage = '';

    const { newUsername, newPassword, confirmNewPassword } = this._RegisterNewUserForm.value;
    this._Loading = false;
    if (newPassword === confirmNewPassword) {
      this.router.navigate(['/dashboard']);
    } else {
      this._ErrorMessage = 'Passwords do not match';
    }
  }
}
