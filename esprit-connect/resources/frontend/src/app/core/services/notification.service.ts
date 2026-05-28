import { HttpClient, HttpResponse } from '@angular/common/http';
import { Injectable, OnDestroy, inject } from '@angular/core';
import { BehaviorSubject, Observable, Subject, interval, of } from 'rxjs';
import { catchError, map, startWith, switchMap, takeUntil, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/** Réponse backend (alignée sur NotificationResponse.java) */
export interface NotificationDto {
  id: number;
  type: string;
  title: string;
  body: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
}

export interface HeaderNotification {
  id: number;
  type: string;
  title: string;
  body: string;
  link?: string | null;
  createdAt: string;
  read: boolean;
}

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  readonly unreadCount$ = new BehaviorSubject<number>(0);

  private readonly stopPolling$ = new Subject<void>();
  /** Émis quand une publication / ressource change (rafraîchir la cloche). */
  readonly refresh$ = new Subject<void>();
  private pollingStarted = false;

  ngOnDestroy(): void {
    this.stopPolling();
  }

  /** Déclenché après publication / traitement d'une ressource pour rafraîchir la cloche. */
  requestRefresh(): void {
    this.refresh$.next();
  }

  startPolling(): void {
    if (!environment.useNotificationsApi || !this.auth.getAccessToken()) return;
    if (this.pollingStarted) return;
    this.pollingStarted = true;

    interval(30_000)
      .pipe(
        startWith(0),
        takeUntil(this.stopPolling$),
        switchMap(() => this.fetchUnreadCount()),
      )
      .subscribe((count) => this.unreadCount$.next(count));
  }

  stopPolling(): void {
    this.pollingStarted = false;
    this.stopPolling$.next();
  }

  loadHeaderPreview(): Observable<{ items: HeaderNotification[]; unread: number }> {
    const token = this.auth.getAccessToken();
    const useApi = environment.useNotificationsApi && !!token;

    if (!useApi) {
      return of(this.demoPreview());
    }

    const url = `${environment.apiBaseUrl}/api/me/notifications?page=0&size=5&sort=createdAt,desc`;
    return this.http.get<SpringPage<NotificationDto>>(url, { observe: 'response' }).pipe(
      map((res: HttpResponse<SpringPage<NotificationDto>>) => {
        const unread = Number(res.headers.get('X-Unread-Count') ?? 0);
        this.unreadCount$.next(unread);
        return {
          items: (res.body?.content ?? []).map((n) => this.mapDto(n)),
          unread,
        };
      }),
      catchError(() => of(this.demoPreview())),
    );
  }

  markAllRead(): Observable<void> {
    return this.http.patch<void>(`${environment.apiBaseUrl}/api/me/notifications/read-all`, {}).pipe(
      tap(() => this.unreadCount$.next(0)),
    );
  }

  private fetchUnreadCount(): Observable<number> {
    return this.http
      .get<{ count: number }>(`${environment.apiBaseUrl}/api/me/notifications/unread-count`)
      .pipe(
        map((r) => r.count),
        catchError(() => of(this.unreadCount$.value)),
      );
  }

  private mapDto(n: NotificationDto): HeaderNotification {
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      link: n.link,
      createdAt: n.createdAt,
      read: n.isRead,
    };
  }

  private demoPreview(): { items: HeaderNotification[]; unread: number } {
    // Aucune notification fictive — renvoyer une liste vide quand l'API est inaccessible
    this.unreadCount$.next(0);
    return { items: [], unread: 0 };
  }
}
