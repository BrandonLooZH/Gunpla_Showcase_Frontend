import { inject, Service } from '@angular/core';
import { environment } from '../../../services/environment';
import { HttpClient, HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, tap, throwError, Observable } from 'rxjs';
import { CanActivateFn, Router } from '@angular/router';
import { I_ApiResponse } from '../../../services/services.models';

interface I_CredentialsBase {
  username: string;
  password: string;
  email: string;
}

// what the server returns: never the password
export interface I_Credentials extends Omit<I_CredentialsBase, 'password'> {
  user_id: number;
  role: string;
}

export type T_Register = I_CredentialsBase;
export type T_Login = Pick<I_CredentialsBase, 'email' | 'password'>;
export type T_UserUpdate = Partial<I_CredentialsBase>; // any subset of the fields

interface TokenPayload {
  name: string;
  user_id: number;
  role: string;
  iat: number;
  exp: number;
}

const TOKEN_KEY = 'access_token';

@Service()
export class LoginServices {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/credentials`;

  // POST /credentials/register   (public)
  register(payload: T_Register): Observable<I_ApiResponse<I_Credentials>> {
    return this.http.post<I_ApiResponse<I_Credentials>>(`${this.baseUrl}/register`, payload);
  }

  // POST /credentials/login   (public)
  login(payload: T_Login) {
    return this.http
      .post<I_ApiResponse<{ user: I_Credentials; token: string }>>(`${this.baseUrl}/login`, payload)
      .pipe(tap((res) => localStorage.setItem(TOKEN_KEY, res.data.token)));
  }

  // PATCH /credentials/me   (update your own account)
  updateMe(payload: T_UserUpdate): Observable<I_ApiResponse<I_Credentials>> {
    return this.http.patch<I_ApiResponse<I_Credentials>>(`${this.baseUrl}/me`, payload);
  }

  // PATCH /credentials/:user_id   (own account, or any account if admin)
  updateUser(userId: number, payload: T_UserUpdate): Observable<I_ApiResponse<I_Credentials>> {
    return this.http.patch<I_ApiResponse<I_Credentials>>(`${this.baseUrl}/${userId}`, payload);
  }

  // DELETE /credentials/me
  deleteMe(): Observable<I_ApiResponse<null>> {
    return this.http
      .delete<I_ApiResponse<null>>(`${this.baseUrl}/me`)
      .pipe(tap(() => this.logout())); // account is gone, so the token is useless
  }

  // DELETE /credentials/:user_id   (own account, or any account if admin)
  deleteUser(userId: number): Observable<I_ApiResponse<null>> {
    return this.http.delete<I_ApiResponse<null>>(`${this.baseUrl}/${userId}`);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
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

  get isAdmin(): boolean {
    return this.payload?.role === 'admin';
  }

  get userId(): number | null {
    return this.payload?.user_id ?? null;
  }
}

// login/register are public: no token needed, and a 401 there just means "wrong password"
const isPublicAuthCall = (url: string) =>
  url.includes('/credentials/login') || url.includes('/credentials/register');

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(LoginServices);
  const router = inject(Router);

  const isOwnApi = req.url.startsWith(environment.apiUrl);
  const isAuthCall = isPublicAuthCall(req.url);
  const token = auth.token;

  const authReq =
    token && isOwnApi && !isAuthCall
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && isOwnApi && !isAuthCall) {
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

export const adminGuard: CanActivateFn = () => {
  const auth = inject(LoginServices);
  const router = inject(Router);
  return (auth.isLoggedIn && auth.isAdmin) || router.createUrlTree(['/gunpla']);
};

// blocks guests from pages that need a real account (edit profile, settings)
export const userGuard: CanActivateFn = () => {
  const auth = inject(LoginServices);
  const router = inject(Router);
  return (auth.isLoggedIn && !auth.isGuest) || router.createUrlTree(['/login']);
};
