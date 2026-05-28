import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LinkedInForgotResponse {
  message: string;
  maskedEmail: string;
  emailSent?: boolean;
  deliveryHint?: string | null;
  /** Présent uniquement en mode développement hors ligne (API indisponible). */
  devCode?: string;
}

export interface LinkedInVerifyCodeResponse {
  message: string;
  resetToken: string;
}

export interface LinkedInMessageResponse {
  message: string;
}

interface DevResetEntry {
  code: string;
  resetToken: string;
  expiresAt: number;
}

const DEV_ACCOUNTS_KEY = 'ec_linkedin_dev_accounts';
const DEV_RESET_PREFIX = 'ec_linkedin_dev_reset_';

@Injectable({ providedIn: 'root' })
export class LinkedInAuthService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/auth/linkedin`;

  login(email: string, password: string): Observable<LinkedInMessageResponse> {
    return this.http.post<LinkedInMessageResponse>(`${this.base}/login`, { email, password }).pipe(
      catchError((err) => (this.shouldUseDevFallback(err) ? this.devLogin(email, password) : throwError(() => err))),
    );
  }

  forgotPassword(email: string): Observable<LinkedInForgotResponse> {
    return this.http.post<LinkedInForgotResponse>(`${this.base}/forgot-password`, { email }).pipe(
      catchError((err) =>
        this.shouldUseDevFallback(err) ? this.devForgotPassword(email) : throwError(() => err),
      ),
    );
  }

  verifyCode(email: string, code: string): Observable<LinkedInVerifyCodeResponse> {
    return this.http.post<LinkedInVerifyCodeResponse>(`${this.base}/verify-code`, { email, code }).pipe(
      catchError((err) =>
        this.shouldUseDevFallback(err) ? this.devVerifyCode(email, code) : throwError(() => err),
      ),
    );
  }

  resetPassword(body: {
    email: string;
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }): Observable<LinkedInMessageResponse> {
    return this.http.post<LinkedInMessageResponse>(`${this.base}/reset-password`, body).pipe(
      catchError((err) =>
        this.shouldUseDevFallback(err) ? this.devResetPassword(body) : throwError(() => err),
      ),
    );
  }

  private shouldUseDevFallback(err: unknown): boolean {
    if (environment.production) return false;
    const status = err instanceof HttpErrorResponse ? err.status : 0;
    return status === 0 || status === 502 || status === 503 || status === 504;
  }

  private devForgotPassword(email: string): Observable<LinkedInForgotResponse> {
    const normalized = email.trim().toLowerCase();
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const entry: DevResetEntry = {
      code,
      resetToken: crypto.randomUUID(),
      expiresAt: Date.now() + 15 * 60 * 1000,
    };
    sessionStorage.setItem(DEV_RESET_PREFIX + normalized, JSON.stringify(entry));
    console.info(`[LinkedIn DEV] Code pour ${normalized} : ${code}`);
    return new Observable((observer) => {
      observer.next({
        message: 'Code généré (mode développement — API hors ligne).',
        maskedEmail: this.maskEmail(normalized),
        emailSent: false,
        deliveryHint:
          "Aucun e-mail n'est envoyé en mode hors ligne. Utilisez le code affiché ci-dessous.",
        devCode: code,
      });
      observer.complete();
    });
  }

  private devVerifyCode(email: string, code: string): Observable<LinkedInVerifyCodeResponse> {
    const normalized = email.trim().toLowerCase();
    const raw = sessionStorage.getItem(DEV_RESET_PREFIX + normalized);
    if (!raw) {
      return throwError(() => new Error('Code invalide ou expiré.'));
    }
    const entry = JSON.parse(raw) as DevResetEntry;
    if (Date.now() > entry.expiresAt || entry.code !== code.trim()) {
      return throwError(() => new Error('Code invalide ou expiré.'));
    }
    return new Observable((observer) => {
      observer.next({
        message: 'Code vérifié.',
        resetToken: entry.resetToken,
      });
      observer.complete();
    });
  }

  private devResetPassword(body: {
    email: string;
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }): Observable<LinkedInMessageResponse> {
    if (body.newPassword !== body.confirmPassword) {
      return throwError(() => new Error('Les mots de passe ne correspondent pas.'));
    }
    const normalized = body.email.trim().toLowerCase();
    const raw = sessionStorage.getItem(DEV_RESET_PREFIX + normalized);
    if (!raw) {
      return throwError(() => new Error('Session de réinitialisation invalide.'));
    }
    const entry = JSON.parse(raw) as DevResetEntry;
    if (entry.resetToken !== body.resetToken) {
      return throwError(() => new Error('Session de réinitialisation invalide.'));
    }
    const accounts = this.readDevAccounts();
    accounts[normalized] = body.newPassword;
    localStorage.setItem(DEV_ACCOUNTS_KEY, JSON.stringify(accounts));
    sessionStorage.removeItem(DEV_RESET_PREFIX + normalized);
    return new Observable((observer) => {
      observer.next({ message: 'Mot de passe mis à jour (mode développement).' });
      observer.complete();
    });
  }

  private devLogin(email: string, password: string): Observable<LinkedInMessageResponse> {
    const normalized = email.trim().toLowerCase();
    const accounts = this.readDevAccounts();
    if (!accounts[normalized] || accounts[normalized] !== password) {
      return throwError(
        () =>
          new Error(
            'Identifiants incorrects. Utilisez « Mot de passe oublié » pour définir un mot de passe.',
          ),
      );
    }
    return new Observable((observer) => {
      observer.next({ message: 'Connexion réussie (mode développement).' });
      observer.complete();
    });
  }

  private readDevAccounts(): Record<string, string> {
    try {
      return JSON.parse(localStorage.getItem(DEV_ACCOUNTS_KEY) ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  }

  private maskEmail(email: string): string {
    const at = email.indexOf('@');
    if (at <= 1) return email;
    return email[0] + '*'.repeat(Math.max(1, at - 1)) + email.slice(at);
  }
}
