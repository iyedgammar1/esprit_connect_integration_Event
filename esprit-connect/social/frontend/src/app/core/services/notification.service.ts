import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';
import { Notification } from '../models/notification.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private readonly API = 'http://localhost:8082/api/notifications';
  unreadCount$ = new BehaviorSubject<number>(0);

  private pollSub?: Subscription;

  constructor(private http: HttpClient, private auth: AuthService) {
    this.auth.currentUser$.subscribe(user => {
      if (user) this.startPolling();
      else { this.stopPolling(); this.unreadCount$.next(0); }
    });
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollSub = interval(30000).pipe(startWith(0),
      switchMap(() => this.http.get<{ count: number }>(`${this.API}/unread-count`))
    ).subscribe({ next: r => this.unreadCount$.next(r.count), error: () => {} });
  }

  private stopPolling(): void { this.pollSub?.unsubscribe(); }

  getNotifications(page = 0) {
    return this.http.get<Notification[]>(`${this.API}?page=${page}`);
  }

  markAllRead() {
    return this.http.put(`${this.API}/read-all`, {});
  }

  delete(id: number) {
    return this.http.delete(`${this.API}/${id}`);
  }

  ngOnDestroy(): void { this.stopPolling(); }
}
