import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { AppUserResponse } from '../models/monitoring.models';
import { ApiResponse } from '../models/api-response.model';
import { AuthService as SocialAuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';
import { MENTORING_API_URL } from '../mentoring.constants';

@Injectable({ providedIn: 'root' })
export class MentoringAuthService {
  private readonly currentUserSubject = new BehaviorSubject<AppUserResponse | null>(null);
  readonly currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private socialAuth: SocialAuthService,
    private router: Router
  ) {}

  isLoggedIn(): boolean {
    return this.socialAuth.isLoggedIn();
  }

  getCurrentUserId(): number {
    return this.currentUserSubject.value?.id ?? 0;
  }

  getCurrentUserSnapshot(): AppUserResponse | null {
    return this.currentUserSubject.value;
  }

  restoreSession(): Observable<AppUserResponse | null> {
    if (!this.socialAuth.isLoggedIn()) {
      return of(null);
    }
    return this.http
      .get<ApiResponse<AppUserResponse>>(`${MENTORING_API_URL}/users/current`)
      .pipe(
        map(r => r.data),
        tap(user => this.currentUserSubject.next(user)),
        catchError(() => of(null))
      );
  }

  getToken(): string | null {
    return this.socialAuth.getToken();
  }

  logout(): void {
    this.currentUserSubject.next(null);
    this.socialAuth.logout();
  }
}
