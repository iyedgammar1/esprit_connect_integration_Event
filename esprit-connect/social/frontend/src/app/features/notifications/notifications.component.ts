import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Notification } from '../../core/models/notification.model';
import { NotificationService } from '../../core/services/notification.service';

interface NotifGroup { label: string; items: Notification[]; }

function notifIcon(type: Notification['type']): string {
  switch (type) {
    case 'LIKE':      return 'bi-heart-fill';
    case 'COMMENT':   return 'bi-chat-fill';
    case 'FOLLOW':    return 'bi-person-plus-fill';
    case 'POLL_VOTE': return 'bi-bar-chart-fill';
    case 'MENTION':   return 'bi-at';
  }
}
function notifColor(type: Notification['type']): string {
  switch (type) {
    case 'LIKE':      return '#ED1C24';
    case 'COMMENT':   return '#16a34a';
    case 'FOLLOW':    return '#2563eb';
    case 'POLL_VOTE': return '#7c3aed';
    case 'MENTION':   return '#d97706';
  }
}
function notifBg(type: Notification['type']): string {
  switch (type) {
    case 'LIKE':      return '#FFF5F5';
    case 'COMMENT':   return '#f0fdf4';
    case 'FOLLOW':    return '#eff6ff';
    case 'POLL_VOTE': return '#f5f3ff';
    case 'MENTION':   return '#fffbeb';
  }
}
function notifText(type: Notification['type']): string {
  switch (type) {
    case 'LIKE':      return 'a réagi à votre publication';
    case 'COMMENT':   return 'a commenté votre publication';
    case 'FOLLOW':    return 'a commencé à vous suivre';
    case 'POLL_VOTE': return 'a voté sur votre sondage';
    case 'MENTION':   return 'vous a mentionné dans une publication';
  }
}

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
<div class="container" style="max-width:680px;padding:32px 16px">

  <!-- Header -->
  <div class="d-flex align-items-center justify-content-between mb-4">
    <div>
      <h4 class="fw-bold mb-0" style="color:var(--text)">Notifications</h4>
      <p class="text-muted mb-0" style="font-size:0.8rem">
        {{ total }} notification{{ total !== 1 ? 's' : '' }}
        <span *ngIf="unread > 0" class="ms-1" style="color:#ED1C24;font-weight:600">· {{ unread }} non lue{{ unread !== 1 ? 's' : '' }}</span>
      </p>
    </div>
    <button *ngIf="unread > 0" class="btn btn-sm btn-outline-danger rounded-pill px-3" (click)="readAll()">
      <i class="bi bi-check2-all me-1"></i>Tout marquer lu
    </button>
  </div>

  <!-- Loading -->
  <div *ngIf="loading" class="text-center py-5">
    <div class="spinner-border" style="color:#ED1C24;width:28px;height:28px;border-width:3px"></div>
  </div>

  <!-- Empty -->
  <div *ngIf="!loading && groups.length === 0"
       class="text-center py-5" style="color:#94a3b8">
    <i class="bi bi-bell-slash" style="font-size:3rem;opacity:0.3"></i>
    <p class="mt-3 fw-semibold">Aucune notification</p>
  </div>

  <!-- Groups -->
  <ng-container *ngFor="let g of groups">
    <p class="fw-bold mb-2 mt-3" style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:#94a3b8">
      {{ g.label }}
    </p>
    <div class="ec-card mb-1" *ngFor="let n of g.items"
         [class.unread-row]="!n.read"
         style="border-radius:12px;overflow:hidden">
      <div class="d-flex align-items-center gap-3 p-3"
           [style.cursor]="n.postId ? 'pointer' : 'default'"
           [routerLink]="n.postId ? ['/posts', n.postId] : null">
        <!-- Icon -->
        <div style="width:42px;height:42px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:1rem"
             [style.background]="getBg(n.type)" [style.color]="getColor(n.type)">
          <i class="bi" [ngClass]="getIcon(n.type)"></i>
        </div>
        <!-- Text -->
        <div class="flex-grow-1 min-w-0">
          <p class="mb-0" style="font-size:0.875rem;color:var(--text);line-height:1.35">
            <strong>{{ n.actorName }}</strong> {{ getText(n.type) }}
          </p>
          <span style="font-size:0.72rem;color:#94a3b8">{{ n.createdAt | date:'d MMM yyyy, HH:mm' }}</span>
        </div>
        <!-- Unread dot -->
        <div *ngIf="!n.read"
             style="width:8px;height:8px;border-radius:50%;background:#ED1C24;flex-shrink:0"></div>
        <!-- Delete -->
        <button class="btn btn-sm btn-link text-muted p-0"
                (click)="remove(n, $event)" title="Supprimer">
          <i class="bi bi-x-lg" style="font-size:0.8rem"></i>
        </button>
      </div>
    </div>
  </ng-container>

  <!-- Load more -->
  <div *ngIf="hasMore" class="text-center mt-4">
    <button class="btn btn-outline-secondary btn-sm rounded-pill px-4" (click)="loadMore()">
      <span *ngIf="!loadingMore">Charger plus</span>
      <span *ngIf="loadingMore"><span class="spinner-border spinner-border-sm me-1"></span>Chargement…</span>
    </button>
  </div>

</div>

<style>
.unread-row { border-left: 3px solid #ED1C24; background: #FFF8F8; }
</style>
  `
})
export class NotificationsComponent implements OnInit {
  notifications: Notification[] = [];
  groups: NotifGroup[] = [];
  loading = false;
  loadingMore = false;
  page = 0;
  hasMore = false;
  total = 0;
  unread = 0;

  constructor(private notifSvc: NotificationService) {}

  ngOnInit(): void {
    this.load();
    this.notifSvc.unreadCount$.subscribe(c => this.unread = c);
  }

  load(): void {
    this.loading = true;
    this.notifSvc.getNotifications(0).subscribe({
      next: list => {
        this.notifications = list;
        this.total = list.length;
        this.hasMore = list.length === 20;
        this.buildGroups();
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  loadMore(): void {
    this.loadingMore = true;
    this.page++;
    this.notifSvc.getNotifications(this.page).subscribe({
      next: list => {
        this.notifications = [...this.notifications, ...list];
        this.total = this.notifications.length;
        this.hasMore = list.length === 20;
        this.buildGroups();
        this.loadingMore = false;
      },
      error: () => { this.loadingMore = false; this.page--; }
    });
  }

  readAll(): void {
    this.notifSvc.markAllRead().subscribe(() => {
      this.notifications.forEach(n => n.read = true);
      this.notifSvc.unreadCount$.next(0);
      this.buildGroups();
    });
  }

  remove(n: Notification, e: Event): void {
    e.stopPropagation();
    this.notifSvc.delete(n.id).subscribe(() => {
      this.notifications = this.notifications.filter(x => x.id !== n.id);
      this.total = this.notifications.length;
      if (!n.read && this.unread > 0) this.notifSvc.unreadCount$.next(--this.unread);
      this.buildGroups();
    });
  }

  private buildGroups(): void {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    const map = new Map<string, Notification[]>();
    for (const n of this.notifications) {
      const d = new Date(n.createdAt); d.setHours(0, 0, 0, 0);
      let label: string;
      if (d >= today) label = "Aujourd'hui";
      else if (d >= yesterday) label = 'Hier';
      else label = new Date(n.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(n);
    }
    this.groups = Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }

  getIcon(t: Notification['type'])  { return notifIcon(t); }
  getColor(t: Notification['type']) { return notifColor(t); }
  getBg(t: Notification['type'])    { return notifBg(t); }
  getText(t: Notification['type'])  { return notifText(t); }
}
