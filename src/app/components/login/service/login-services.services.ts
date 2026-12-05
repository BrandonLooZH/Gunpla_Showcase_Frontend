import { inject, Service } from '@angular/core';
import { environment } from '../../../services/environment';
import { HttpClient, HttpInterceptorFn, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { catchError, Observable, tap, throwError } from 'rxjs';
import { CanActivateFn, Router } from '@angular/router';

export interface I_LoginRequest {
  _username: string;
  _password: string;
}

export interface I_LoginResponse {
  access_token: string;
  token_type: string;
}

interface TokenPayload {
  sub: string;
  name: string;
  job_title: string;
  role: 'user' | 'guest';
  exp: number;
}

@Service()
export class LoginServices {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/auth`;

  login(req: I_LoginRequest): Observable<I_LoginResponse> {
    return this.http
      .post<I_LoginResponse>(`${this.baseUrl}/login`, {
        username: req._username,
        password: req._password,
      })
      .pipe(tap((res) => localStorage.setItem('access_token', res.access_token)));
  }

  loginAsGuest(): Observable<I_LoginResponse> {
    return this.http
      .post<I_LoginResponse>(`${this.baseUrl}/guest`, {})
      .pipe(tap((res) => localStorage.setItem('access_token', res.access_token)));
  }

  logout(): void {
    localStorage.removeItem('access_token');
  }

  get token(): string | null {
    return localStorage.getItem('access_token');
  }

  get payload(): TokenPayload | null {
    const token = this.token;
    if (!token) return null;
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
          .join(''),
      );
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  get isLoggedIn(): boolean {
    const p = this.payload;
    return !!p && p.exp * 1000 > Date.now();
  }

  get isGuest(): boolean {
    return this.payload?.role === 'guest';
  }
  get userId(): number | null {
    return this.payload ? +this.payload.sub : null;
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(LoginServices);
  const router = inject(Router);

  const isAuthCall = req.url.includes('/auth/');
  const token = auth.token;

  const authReq =
    token && !isAuthCall ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isAuthCall) {
        auth.logout();
        router.navigate(['/login']);
      }
      return throwError(() => err);
    }),
  );
};

export const authGuard: CanActivateFn = () => {
  const auth = inject(LoginServices);
  const router = inject(Router);
  if (auth.isLoggedIn) return true;
  auth.logout(); // clear any expired token
  return router.createUrlTree(['/login']);
};

// blocks guests from pages that need a real account (edit profile, settings)
export const userGuard: CanActivateFn = () => {
  const auth = inject(LoginServices);
  const router = inject(Router);
  return (auth.isLoggedIn && !auth.isGuest) || router.createUrlTree(['/login']);
};
