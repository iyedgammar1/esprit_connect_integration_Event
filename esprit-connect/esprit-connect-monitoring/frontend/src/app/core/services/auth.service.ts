import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { AppUserResponse } from '../models/monitoring.models';
import { UserService } from './user.service';

/**
 * Test-only auth layer. Persists the selected user id in localStorage and
 * sends it via X-USER-ID (interceptor). Replace with real auth later.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  static readonly USER_ID_KEY = 'currentUserId';
  static readonly SESSION_KEY = 'testAuthSession';

  private readonly currentUserIdSubject = new BehaviorSubject<number | null>(this.readStoredUserId());
  readonly currentUserId$ = this.currentUserIdSubject.asObservable();

  private readonly currentUserSubject = new BehaviorSubject<AppUserResponse | null>(null);
  readonly currentUser$ = this.currentUserSubject.asObservable();

  constructor(private userService: UserService) {
    const storedId = this.readStoredUserId();
    if (storedId && this.isLoggedIn()) {
      this.currentUserIdSubject.next(storedId);
    }
  }

  isLoggedIn(): boolean {
    return localStorage.getItem(AuthService.SESSION_KEY) === 'true';
  }

  getCurrentUserId(): number {
    const id = this.currentUserIdSubject.value ?? this.readStoredUserId();
    return id && id > 0 ? id : 1;
  }

  getCurrentUserSnapshot(): AppUserResponse | null {
    return this.currentUserSubject.value;
  }

  login(userId: number): Observable<AppUserResponse> {
    localStorage.setItem(AuthService.USER_ID_KEY, String(userId));
    localStorage.setItem(AuthService.SESSION_KEY, 'true');
    this.currentUserIdSubject.next(userId);

    return this.userService.getCurrent().pipe(
      tap(user => this.currentUserSubject.next(user))
    );
  }

  logout(): void {
    localStorage.removeItem(AuthService.USER_ID_KEY);
    localStorage.removeItem(AuthService.SESSION_KEY);
    this.currentUserIdSubject.next(null);
    this.currentUserSubject.next(null);
  }

  restoreSession(): Observable<AppUserResponse | null> {
    if (!this.isLoggedIn()) {
      return of(null);
    }

    const id = this.readStoredUserId();
    if (!id) {
      this.logout();
      return of(null);
    }

    this.currentUserIdSubject.next(id);
    return this.userService.getCurrent().pipe(
      tap(user => this.currentUserSubject.next(user)),
      catchError(() => {
        this.logout();
        return of(null);
      })
    );
  }

  private readStoredUserId(): number | null {
    const raw = localStorage.getItem(AuthService.USER_ID_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
}
