import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs';

export interface AuthResponse { token: string; email: string; role: string; }
export interface Credentials { email: string; password: string; rememberMe: boolean; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  submit(mode: 'login' | 'register', body: Credentials) {
    return this.http.post<AuthResponse>(`/api/auth/${mode}`, body).pipe(
      tap(res => {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        (body.rememberMe ? localStorage : sessionStorage).setItem('token', res.token);
      })
    );
  }
}
