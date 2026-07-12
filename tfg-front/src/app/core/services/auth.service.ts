import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { STORAGE_KEYS, UserRole } from '../constants';
import { AuthResponse } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private apiUrl = `${environment.apiUrl}/auth`;

  login(identifier: string, password: string) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { identifier, password }).pipe(
      tap(response => {
        localStorage.setItem(STORAGE_KEYS.TOKEN, response.accessToken);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
        if (response.user != null) {
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.user));
        }
      })
    );
  }

  refreshTokens(): Observable<AuthResponse> {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    return this.http.post<AuthResponse>(`${this.apiUrl}/refresh`, { refreshToken }).pipe(
      tap(response => {
        localStorage.setItem(STORAGE_KEYS.TOKEN, response.accessToken);
        localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, response.refreshToken);
      })
    );
  }

  getAccessToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
  }

  getUserId(): string | null {
    const user = localStorage.getItem(STORAGE_KEYS.USER);
    if (!user) return null;
    try {
      return JSON.parse(user).id ?? null;
    } catch {
      return null;
    }
  }

  getRole(): string | null {
    const user = localStorage.getItem(STORAGE_KEYS.USER);
    if (!user) return null;
    try {
      return JSON.parse(user).rol ?? null;
    } catch {
      return null;
    }
  }

  getDefaultDestination(): string {
    const role = this.getRole();
    return (role === UserRole.JEFE_TALLER || role === UserRole.ENCARGADO_AREA) ? '/work-orders'
      : '/dashboard';
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.getRole();
    return role !== null && roles.includes(role as UserRole);
  }

  logout() {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.TENANT);
    this.router.navigate(['/login']);
  }

  changePassword(contrasena_actual: string, nueva_contrasena: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/change-password`, { contrasena_actual, nueva_contrasena });
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/reset-password`, { token, password });
  }
}
