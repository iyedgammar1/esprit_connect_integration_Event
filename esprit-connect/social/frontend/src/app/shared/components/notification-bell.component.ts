import { Component, OnInit, HostListener, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { Notification } from '../../core/models/notification.model';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
<div class="notif-wrap" (click)="toggle($event)">
  <button class="notif-btn" [class.has-notif]="count > 0" title="Notifications">
    <i class="bi bi-bell-fill"></i>
    <span *ngIf="count > 0" class="notif-badge">{{ count > 99 ? '99+' : count }}</span>
  </button>

  <!-- Dropdown -->
  <div *ngIf="open" class="notif-panel" (click)="$event.stopPropagation()">
    <div class="notif-header">
      <span class="fw-bold" style="font-size:0.9rem">Notifications</span>
      <button *ngIf="notifications.length > 0" class="notif-read-all" (click)="readAll()">
        Tout marquer lu
      </button>
    </div>

    <div *ngIf="loading" class="text-center py-3">
      <div class="spinner-border spinner-border-sm" style="color:#ED1C24;width:18px;height:18px;border-width:2px"></div>
    </div>

    <div *ngIf="!loading && notifications.length === 0" class="notif-empty">
      <i class="bi bi-bell-slash" style="font-size:1.5rem;opacity:0.3"></i>
      <span>Aucune notification</span>
    </div>

    <div class="notif-list">
      <div *ngFor="let n of notifications"
           class="notif-item" [class.unread]="!n.read"
           [routerLink]="n.postId ? ['/posts', n.postId] : null"
           [style.cursor]="n.postId ? 'pointer' : 'default'"
           (click)="n.postId ? (open = false) : null">
        <div class="notif-icon"
             [style.background]="getBg(n.type)" [style.color]="getColor(n.type)">
          <i class="bi" [ngClass]="getIcon(n.type)"></i>
        </div>
        <div class="flex-grow-1 min-w-0">
          <p class="notif-text">
            <strong>{{ n.actorName }}</strong> {{ getText(n.type) }}
          </p>
          <span class="notif-time">{{ n.createdAt | date:'d MMM, HH:mm' }}</span>
        </div>
        <button class="notif-del" (click)="remove(n, $event)" title="Supprimer">
          <i class="bi bi-x"></i>
        </button>
      </div>
    </div>

    <!-- Footer -->
    <div style="border-top:1px solid #f1f5f9;padding:10px 14px;text-align:center">
      <a routerLink="/notifications" (click)="open=false"
         style="font-size:0.78rem;color:#ED1C24;font-weight:600;text-decoration:none">
        Voir toutes les notifications
      </a>
    </div>
  </div>
</div>

<style>
.notif-wrap { position: relative; }
.notif-btn {
  width: 38px; height: 38px; border-radius: 50%; border: none;
  background: #f1f5f9; color: #475569; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.05rem; position: relative; transition: background 0.15s;
}
.notif-btn:hover, .notif-btn.has-notif { background: #FFF5F5; color: #ED1C24; }
.notif-badge {
  position: absolute; top: -3px; right: -3px;
  background: #ED1C24; color: white; border-radius: 20px;
  font-size: 0.6rem; font-weight: 700; padding: 1px 5px;
  border: 2px solid white; line-height: 1.4; min-width: 18px; text-align: center;
  animation: popIn 0.3s ease;
}
@keyframes popIn { 0% { transform: scale(0) } 70% { transform: scale(1.2) } 100% { transform: scale(1) } }

.notif-panel {
  position: absolute; top: calc(100% + 10px); right: 0;
  width: 320px; background: white; border-radius: 14px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.15); border: 1px solid #e2e8f0;
  z-index: 500; animation: dropDown 0.15s ease; overflow: hidden;
}
@keyframes dropDown { from { opacity:0; transform:translateY(-6px) } to { opacity:1; transform:translateY(0) } }

.notif-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px; border-bottom: 1px solid #f1f5f9;
}
.notif-read-all {
  font-size: 0.72rem; color: #ED1C24; font-weight: 600; background: none;
  border: none; cursor: pointer; padding: 0;
}
.notif-read-all:hover { text-decoration: underline; }

.notif-empty {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 28px; color: #94a3b8; font-size: 0.82rem;
}
.notif-list { max-height: 360px; overflow-y: auto; }
.notif-item {
  display: flex; align-items: center; gap: 10px; padding: 10px 14px;
  cursor: pointer; transition: background 0.12s; border-bottom: 1px solid #f8fafc;
}
.notif-item:hover { background: #f8fafc; }
.notif-item.unread { background: #FFF5F5; }
.notif-item.unread:hover { background: #fee2e2; }

.notif-icon {
  width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 0.85rem;
}
.notif-text { font-size: 0.82rem; color: #1e293b; margin: 0; line-height: 1.35; }
.notif-time { font-size: 0.7rem; color: #94a3b8; }
.notif-del {
  background: none; border: none; color: #94a3b8; cursor: pointer;
  padding: 2px 4px; opacity: 0; transition: opacity 0.12s; flex-shrink: 0;
}
.notif-item:hover .notif-del { opacity: 1; }
.notif-del:hover { color: #ef4444; }
</style>
  `
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  open = false;
  count = 0;
  notifications: Notification[] = [];
  loading = false;
  private sub?: Subscription;

  constructor(private notifSvc: NotificationService) {}

  ngOnInit(): void {
    this.sub = this.notifSvc.unreadCount$.subscribe(c => this.count = c);
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  @HostListener('document:click')
  onDocClick(): void { this.open = false; }

  toggle(e: Event): void {
    e.stopPropagation();
    this.open = !this.open;
    if (this.open && this.notifications.length === 0) this.load();
  }

  load(): void {
    this.loading = true;
    this.notifSvc.getNotifications().subscribe({
      next: list => { this.notifications = list; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  readAll(): void {
    this.notifSvc.markAllRead().subscribe(() => {
      this.notifications.forEach(n => n.read = true);
      this.count = 0;
      this.notifSvc.unreadCount$.next(0);
    });
  }

  remove(n: Notification, e: Event): void {
    e.stopPropagation();
    this.notifSvc.delete(n.id).subscribe(() => {
      this.notifications = this.notifications.filter(x => x.id !== n.id);
      if (!n.read && this.count > 0) this.notifSvc.unreadCount$.next(--this.count);
    });
  }

  getIcon(type: Notification['type']): string {
    switch (type) {
      case 'LIKE':      return 'bi-heart-fill';
      case 'COMMENT':   return 'bi-chat-fill';
      case 'FOLLOW':    return 'bi-person-plus-fill';
      case 'POLL_VOTE': return 'bi-bar-chart-fill';
      case 'MENTION':   return 'bi-at';
    }
  }

  getColor(type: Notification['type']): string {
    switch (type) {
      case 'LIKE':      return '#ED1C24';
      case 'COMMENT':   return '#16a34a';
      case 'FOLLOW':    return '#2563eb';
      case 'POLL_VOTE': return '#7c3aed';
      case 'MENTION':   return '#d97706';
    }
  }

  getBg(type: Notification['type']): string {
    switch (type) {
      case 'LIKE':      return '#FFF5F5';
      case 'COMMENT':   return '#f0fdf4';
      case 'FOLLOW':    return '#eff6ff';
      case 'POLL_VOTE': return '#f5f3ff';
      case 'MENTION':   return '#fffbeb';
    }
  }

  getText(type: Notification['type']): string {
    switch (type) {
      case 'LIKE':      return 'a réagi à votre publication';
      case 'COMMENT':   return 'a commenté votre publication';
      case 'FOLLOW':    return 'a commencé à vous suivre';
      case 'POLL_VOTE': return 'a voté sur votre sondage';
      case 'MENTION':   return 'vous a mentionné';
    }
  }
}
