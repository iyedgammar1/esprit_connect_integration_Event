import { Injectable, computed, signal } from '@angular/core';

const STORAGE_KEY = 'esprit_access_token';
const USER_KEY = 'esprit_session_user';
const MAIN_APP_LOGIN = 'http://localhost:4201/login';

export type Role = 'ROLE_ADMIN' | 'ROLE_STUDENT' | 'ROLE_ALUMNI' | 'ROLE_RECRUITER' | 'ROLE_TEACHER' | 'ROLE_TEACHER_STAFF';

export interface SessionUser {
  email: string;
  role: Role;
  displayName: string;
  id?: number;
}

const ROLE_LABELS: Record<Role, string> = {
  ROLE_ADMIN: 'Administrateur',
  ROLE_STUDENT: 'Étudiant',
  ROLE_ALUMNI: 'Alumni',
  ROLE_RECRUITER: 'Recruteur',
  ROLE_TEACHER: 'Enseignant',
  ROLE_TEACHER_STAFF: 'Staff enseignant',
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly token = signal<string | null>(null);
  private readonly sessionUser = signal<SessionUser | null>(null);

  readonly user = computed(() => this.sessionUser());
  readonly isAdmin = computed(() => this.sessionUser()?.role === 'ROLE_ADMIN');

  constructor() {
    if (typeof localStorage !== 'undefined') {
      const t = localStorage.getItem(STORAGE_KEY);
      this.token.set(t);
      const raw = localStorage.getItem(USER_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<SessionUser>;
          if (parsed.role) {
            this.sessionUser.set({
              email: parsed.email ?? '',
              role: this.normalizeRole(parsed.role),
              displayName: parsed.displayName || ROLE_LABELS[this.normalizeRole(parsed.role)],
              id: parsed.id,
            });
          }
        } catch {
          /* ignore */
        }
      }
      if (t && !this.sessionUser()) {
        const fallbackRole = this.decodeRoleFromToken(t);
        this.sessionUser.set({
          email: this.decodeSubjectFromToken(t) ?? '',
          role: fallbackRole ?? 'ROLE_STUDENT',
          displayName: ROLE_LABELS[fallbackRole ?? 'ROLE_STUDENT'],
        });
      }
    }
  }

  getAccessToken(): string | null {
    return this.token() ?? (typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null);
  }

  initFromSso(token: string, role: string | null, email: string | null, fullName: string | null): void {
    this.token.set(token);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, token);
    }
    const normalizedRole = this.normalizeRole(role ?? 'STUDENT');
    const displayName = fullName?.trim() || ROLE_LABELS[normalizedRole];
    const user: SessionUser = {
      email: email?.trim() || this.decodeSubjectFromToken(token) || '',
      role: normalizedRole,
      displayName,
    };
    this.sessionUser.set(user);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  }

  logout(): void {
    this.token.set(null);
    this.sessionUser.set(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(USER_KEY);
    }
    window.location.href = MAIN_APP_LOGIN;
  }

  roleLabel(role?: Role | null): string {
    return role ? ROLE_LABELS[role] ?? role : '';
  }

  decodeRoleFromToken(token?: string): Role | null {
    const t = token ?? this.getAccessToken();
    if (!t) return null;
    const claims = this.parseJwt(t);
    if (!claims) return null;
    const rawRole = (claims['role'] as string) || (Array.isArray(claims['roles']) ? claims['roles'][0] : null);
    return rawRole ? this.normalizeRole(rawRole) : null;
  }

  decodeSubjectFromToken(token?: string): string | null {
    const t = token ?? this.getAccessToken();
    if (!t) return null;
    const claims = this.parseJwt(t);
    return (claims?.['sub'] as string) ?? null;
  }

  private parseJwt(token: string): Record<string, unknown> | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const norm = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
      const json = decodeURIComponent(
        atob(padded)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join(''),
      );
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  private normalizeRole(raw: string): Role {
    const upper = raw.toUpperCase();
    const withPrefix = upper.startsWith('ROLE_') ? upper : `ROLE_${upper}`;
    return (Object.keys(ROLE_LABELS).includes(withPrefix) ? withPrefix : 'ROLE_STUDENT') as Role;
  }
}
