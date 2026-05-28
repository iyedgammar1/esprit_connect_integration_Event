import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ModuleNavigationService {
  private readonly tokenKeys = ['event_token', 'esp_token'];
  private readonly userKeys = ['event_user', 'esp_user'];

  initFromUrlParams(): void {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token') || params.get('ssoToken');
    const rawUser = params.get('user') || params.get('ssoUser');

    if (!token && !rawUser) {
      return;
    }

    const user = this.normalizeUser(token, rawUser, params);
    if (token) {
      this.writeStoredValue('event_token', token);
      this.writeStoredValue('esp_token', token);
    }
    if (user) {
      const value = JSON.stringify(user);
      this.writeStoredValue('event_user', value);
      this.writeStoredValue('esp_user', value);
    }

    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    window.history.replaceState({}, document.title, cleanUrl || '/events');
  }

  isLoggedIn(): boolean {
    return !!this.currentToken();
  }

  displayName(): string {
    const user = this.currentUser();
    return String(user?.['fullName'] ?? user?.['name'] ?? user?.['email'] ?? 'Utilisateur');
  }

  role(): string {
    const user = this.currentUser();
    return this.cleanRole(String(user?.['role'] ?? 'STUDENT'));
  }

  avatarInitial(): string {
    return this.displayName().trim().charAt(0).toUpperCase() || 'U';
  }

  avatarClass(): string {
    return 'av-' + this.avatarInitial().toLowerCase();
  }

  logout(): void {
    this.removeStoredValue('event_token');
    this.removeStoredValue('event_user');
    this.removeStoredValue('esp_token');
    this.removeStoredValue('esp_user');
    window.location.href = 'http://localhost:4200/?logout=1';
  }

  goSocial(path: string = '/home'): void {
    window.location.href = this.buildSocialUrl(path);
  }

  goResources(): void {
    const params = this.buildSessionParams();
    window.location.href = `http://localhost:4203/?${params.toString()}`;
  }

  private buildSocialUrl(path: string): string {
    const params = this.buildSessionParams();
    params.set('returnUrl', path);
    return `http://localhost:4201/sso?${params.toString()}`;
  }

  private buildSessionParams(): URLSearchParams {
    const token = this.currentToken() || '';
    const user = this.currentUser();
    const role = this.cleanRole(String(user?.['role'] ?? 'STUDENT'));
    const email = String(user?.['email'] ?? '');
    const fullName = String(user?.['fullName'] ?? user?.['name'] ?? email);
    const userId = String(user?.['userId'] ?? user?.['id'] ?? 1);

    return new URLSearchParams({
      token,
      role,
      email,
      fullName,
      userId,
      user: JSON.stringify({ role, email, fullName, userId })
    });
  }

  private parseUser(rawUser: string | null): Record<string, unknown> | null {
    if (!rawUser) return null;
    try {
      return JSON.parse(rawUser);
    } catch {
      return null;
    }
  }

  private cleanRole(role: string): string {
    return role.replace('ROLE_', '');
  }

  private currentUser(): Record<string, unknown> | null {
    return this.parseUser(this.readStoredValue(this.userKeys));
  }

  private currentToken(): string | null {
    return this.readStoredValue(this.tokenKeys);
  }

  private readStoredValue(keys: string[]): string | null {
    for (const key of keys) {
      const value = sessionStorage.getItem(key) || localStorage.getItem(key);
      if (value) {
        return value;
      }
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

  private normalizeUser(token: string | null, rawUser: string | null, params: URLSearchParams): Record<string, unknown> | null {
    const parsed = this.parseUser(rawUser);
    const payload = token ? this.decodeTokenPayload(token) : null;
    const source: Record<string, unknown> = parsed || payload || {};
    const userId = String(params.get('userId') || source['userId'] || source['id'] || payload?.['id'] || 1);
    const email = String(params.get('email') || source['email'] || payload?.['sub'] || payload?.['email'] || '');
    const role = this.cleanRole(String(params.get('role') || source['role'] || payload?.['role'] || 'STUDENT'));
    const fullName = String(params.get('fullName') || source['fullName'] || source['name'] || email || 'Utilisateur');

    if (!token && !email && !fullName) {
      return null;
    }

    return {
      ...source,
      userId,
      id: Number(userId) || userId,
      email,
      fullName,
      role
    };
  }

  private decodeTokenPayload(token: string): Record<string, unknown> | null {
    try {
      const payload = token.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  }
}
