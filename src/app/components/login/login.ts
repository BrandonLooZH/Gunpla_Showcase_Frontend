import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, switchMap } from 'rxjs';
import { InputsModule } from '@progress/kendo-angular-inputs';
import { ButtonsModule } from '@progress/kendo-angular-buttons';
import { LabelComponent } from '@progress/kendo-angular-label';
import { LoginServices } from './service/login-services.services';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, InputsModule, ButtonsModule, LabelComponent],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login implements OnInit {
  _Loading = false;
  _ErrorMessage = '';

  _LoginForm!: FormGroup;
  _RegisterNewUserForm!: FormGroup;

  _IsRegisteringNewUser = false;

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
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });

    this._RegisterNewUserForm = this.fb.group({
      newUsername: ['', [Validators.required]],
      newEmail: ['', [Validators.required, Validators.email]],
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

    const { email, password } = this._LoginForm.value;

    this.loginServices
      .login({ email, password })
      .pipe(finalize(() => (this._Loading = false)))
      .subscribe({
        next: () => this.router.navigate(['/dashboard']),
        error: (err: HttpErrorResponse) => {
          this._ErrorMessage = this.getErrorMessage(err);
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

  registerNewUser() {
    if (this._RegisterNewUserForm.invalid) {
      this._ErrorMessage = 'Please fill in all required fields.';
      return;
    }

    const { newUsername, newEmail, newPassword, confirmNewPassword } =
      this._RegisterNewUserForm.value;

    if (newPassword !== confirmNewPassword) {
      this._ErrorMessage = 'Passwords do not match';
      return;
    }

    this._Loading = true;
    this._ErrorMessage = '';

    this.loginServices
      .register({ username: newUsername, email: newEmail, password: newPassword })
      .pipe(
        // register doesn't return a token, so log in right after it succeeds
        switchMap(() => this.loginServices.login({ email: newEmail, password: newPassword })),
        finalize(() => (this._Loading = false)),
      )
      .subscribe({
        next: () => this.router.navigate(['/dashboard']),
        error: (err: HttpErrorResponse) => {
          this._ErrorMessage = this.getErrorMessage(err);
        },
      });
  }

  private getErrorMessage(err: HttpErrorResponse): string {
    if (err.status === 0) return 'Cannot reach the server. Please try again.';
    return err.error?.message ?? 'Something went wrong. Please try again.';
  }
}