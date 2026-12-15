import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthAccess, AuthResponse, LoginRequest } from './auth.models';
import { API_BASE_URL } from './api-url';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenStorageKey = 'token';
  private readonly accessStorageKey = 'access';

  constructor(private readonly http: HttpClient) {}

  login(username: string, password: string): Observable<AuthResponse> {
    const request: LoginRequest = { username, password };
    return this.http.post<AuthResponse>(`${API_BASE_URL}/auth/login`, request).pipe(
      tap((response) => this.storeSession(response)),
    );
  }

  getToken(): string | null {
    return typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem(this.tokenStorageKey);
  }

  getAccess(): AuthAccess | null {
    if (typeof localStorage === 'undefined') return null;
    const access = localStorage.getItem(this.accessStorageKey);
    if (!access) return null;

    try {
      const parsed: unknown = JSON.parse(access);
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        !('id' in parsed) ||
        typeof parsed.id !== 'string' ||
        !('username' in parsed) ||
        typeof parsed.username !== 'string' ||
        !('permissions' in parsed) ||
        !Array.isArray(parsed.permissions) ||
        !parsed.permissions.every((permission) => typeof permission === 'string')
      ) {
        localStorage.removeItem(this.accessStorageKey);
        return null;
      }
      return parsed as AuthAccess;
    } catch {
      localStorage.removeItem(this.accessStorageKey);
      return null;
    }
  }

  isAuthenticated(): boolean {
    return Boolean(this.getToken()?.trim() && this.getAccess());
  }

  hasPermission(permission: string): boolean {
    return this.getAccess()?.permissions.includes(permission) ?? false;
  }

  getHomeUrl(): string {
    if (this.hasPermission('view-tasks')) return '/home/board';
    if (this.hasPermission('manage-users')) return '/home/access';
    if (this.hasPermission('view-settings') || this.hasPermission('manage-settings')) {
      return '/home/settings';
    }
    return '/login';
  }

  logout(): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(this.tokenStorageKey);
    localStorage.removeItem(this.accessStorageKey);
  }

  private storeSession(response: AuthResponse): void {
    if (typeof localStorage === 'undefined') {
      throw new Error('Local storage is unavailable; the session could not be saved.');
    }
    localStorage.setItem(this.tokenStorageKey, response.accessToken);
    localStorage.setItem(this.accessStorageKey, JSON.stringify(response.access));
  }
}
