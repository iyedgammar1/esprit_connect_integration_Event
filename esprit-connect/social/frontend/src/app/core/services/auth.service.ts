import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest } from '../models/auth.model';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = 'http://localhost:8082/api/auth';
  private readonly TOKEN_KEY = 'esp_token';
  private readonly USER_KEY = 'esp_user';

  private currentUserSubject = new BehaviorSubject<AuthResponse | null>(
    this.loadUser()
  );
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  login(req: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API}/login`, req).pipe(
      tap(res => this.saveSession(res))
    );
  }

  register(req: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API}/register`, req).pipe(
      tap(res => this.saveSession(res))
    );
  }

  logout(): void {
    this.clearStoredSession();
    this.currentUserSubject.next(null);
    // SSO: redirige vers le login centralise et signale a l'auth de vider sa session
    window.location.href = 'http://localhost:4200/?logout=1';
  }

  getToken(): string | null {
    return sessionStorage.getItem(this.TOKEN_KEY) || localStorage.getItem(this.TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  isAdmin(): boolean {
    if (this.currentUserSubject.value?.role === 'ADMIN') return true;
    // Fallback: decode role from JWT (SSO depuis esprit-connect-auth)
    const token = this.getToken();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload?.role === 'ADMIN';
    } catch { return false; }
  }

  patchCurrentUser(patch: Partial<AuthResponse>): void {
    const current = this.currentUserSubject.value;
    if (!current) return;
    const updated = { ...current, ...patch };
    this.writeStoredValue(this.USER_KEY, JSON.stringify(updated));
    this.currentUserSubject.next(updated);
  }

  getCurrentUser(): AuthResponse | null {
    return this.currentUserSubject.value;
  }

  completeSsoLogin(token: string, userData?: unknown): void {
    const normalizedUser = this.normalizeSsoUser(token, userData);
    this.writeStoredValue(this.TOKEN_KEY, token);
    if (normalizedUser) {
      this.writeStoredValue(this.USER_KEY, JSON.stringify(normalizedUser));
      this.currentUserSubject.next(normalizedUser);
      return;
    }
    this.removeStoredValue(this.USER_KEY);
    this.currentUserSubject.next(null);
  }

  private saveSession(res: AuthResponse): void {
    this.writeStoredValue(this.TOKEN_KEY, res.token);
    this.writeStoredValue(this.USER_KEY, JSON.stringify(res));
    this.currentUserSubject.next(res);
  }

  private loadUser(): AuthResponse | null {
    const stored = this.loadStoredSession();
    if (!stored) {
      return null;
    }
    try {
      const parsed = JSON.parse(stored.rawUser);
      const normalizedUser = this.normalizeSsoUser(stored.token, parsed);
      if (normalizedUser) {
        this.writeStoredValue(this.USER_KEY, JSON.stringify(normalizedUser));
      }
      return normalizedUser;
    } catch {
      return null;
    }
  }

  private loadStoredSession(): { token: string; rawUser: string } | null {
    const sessionToken = sessionStorage.getItem(this.TOKEN_KEY);
    const sessionUser = sessionStorage.getItem(this.USER_KEY);
    if (sessionToken && sessionUser) {
      return { token: sessionToken, rawUser: sessionUser };
    }

    const localToken = localStorage.getItem(this.TOKEN_KEY);
    const localUser = localStorage.getItem(this.USER_KEY);
    if (localToken && localUser) {
      sessionStorage.setItem(this.TOKEN_KEY, localToken);
      sessionStorage.setItem(this.USER_KEY, localUser);
      return { token: localToken, rawUser: localUser };
    }

    return null;
  }

  private writeStoredValue(key: string, value: string): void {
    sessionStorage.setItem(key, value);
    localStorage.setItem(key, value);
  }

  private removeStoredValue(key: string): void {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  }

  private clearStoredSession(): void {
    this.removeStoredValue(this.TOKEN_KEY);
    this.removeStoredValue(this.USER_KEY);
  }

  private normalizeSsoUser(token: string, userData?: unknown): AuthResponse | null {
    const payload = this.decodeTokenPayload(token);
    const source = this.unwrapUser(userData);
    const userId = Number(source?.['userId'] ?? source?.['id'] ?? payload?.['userId'] ?? payload?.['id'] ?? 0);
    const email = String(source?.['email'] ?? payload?.['sub'] ?? payload?.['email'] ?? '');
    const role = String(source?.['role'] ?? payload?.['role'] ?? 'STUDENT') as AuthResponse['role'];
    const firstName = String(source?.['firstName'] ?? '').trim();
    const lastName = String(source?.['lastName'] ?? '').trim();
    const fullName = String(
      source?.['fullName']
      ?? source?.['name']
      ?? [firstName, lastName].filter(Boolean).join(' ')
      ?? ''
    ).trim() || email;

    if (!token || !userId || !email) {
      return null;
    }

    return {
      token,
      type: String(source?.['type'] ?? source?.['tokenType'] ?? 'Bearer'),
      userId,
      fullName,
      email,
      role
    };
  }

  private unwrapUser(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object') {
      return null;
    }
    const candidate = value as Record<string, unknown>;
    const nested = candidate['user'];
    return nested && typeof nested === 'object'
      ? nested as Record<string, unknown>
      : candidate;
  }

  private decodeTokenPayload(token: string): Record<string, unknown> | null {
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch {
      return null;
    }
  }
}
