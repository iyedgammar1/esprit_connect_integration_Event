import { CommonModule, DatePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { merge, switchMap } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService, HeaderNotification } from '../../core/services/notification.service';
import { ResourceDto, ResourceService } from '../../core/services/resource.service';

@Component({
  selector: 'app-top-header',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink],
  templateUrl: './top-header.component.html',
  styleUrl: './top-header.component.scss',
})
export class TopHeaderComponent implements OnInit {
  private readonly notifications = inject(NotificationService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly resourcesApi = inject(ResourceService);

  readonly user = this.auth.user;
  readonly isAdmin = this.auth.isAdmin;
  readonly items = signal<HeaderNotification[]>([]);
  readonly unread = signal(0);
  readonly notifOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly adminOpen = signal(false);
  readonly notifLoading = signal(false);
  readonly darkMode = signal(false);

  // ── Review modal ──────────────────────────────────────────────────────────
  readonly reviewOpen = signal(false);
  readonly reviewResource = signal<ResourceDto | null>(null);
  readonly reviewNote = signal('');
  readonly reviewLoading = signal(false);
  readonly reviewSubmitting = signal(false);

  ngOnInit(): void {
    // Init dark mode depuis localStorage (partagé avec Social)
    try {
      const saved = localStorage.getItem('esp_dark_mode');
      if (saved === '1') { this.darkMode.set(true); document.body.classList.add('dark'); }
    } catch {}

    this.notifications.startPolling();
    this.notifications.unreadCount$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((c) => this.unread.set(c));

    merge(this.notifications.refresh$)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap(() => this.notifications.loadHeaderPreview()),
      )
      .subscribe((res) => {
        this.items.set(res.items);
        this.unread.set(res.unread);
        this.notifLoading.set(false);
      });

    this.reloadNotifs();
  }

  toggleNotif(): void {
    this.notifOpen.update((v) => !v);
    this.profileOpen.set(false);
    this.adminOpen.set(false);
    if (this.notifOpen()) this.reloadNotifs();
  }

  toggleAdmin(): void {
    this.adminOpen.update((v) => !v);
    this.notifOpen.set(false);
    this.profileOpen.set(false);
  }

  toggleDarkMode(): void {
    this.darkMode.update((v) => !v);
    if (this.darkMode()) {
      document.body.classList.add('dark');
      localStorage.setItem('esp_dark_mode', '1');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('esp_dark_mode', '0');
    }
  }

  goSocial(path: string): void {
    window.location.href = `http://localhost:4201${path}`;
  }

  getAvatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  markAllRead(ev: Event): void {
    ev.stopPropagation();
    this.notifications.markAllRead().subscribe(() => {
      this.items.update((list) => list.map((n) => ({ ...n, read: true })));
      this.unread.set(0);
    });
  }

  private reloadNotifs(): void {
    this.notifLoading.set(true);
    this.notifications.loadHeaderPreview().subscribe({
      next: (res) => {
        this.items.set(res.items);
        this.unread.set(res.unread);
        this.notifLoading.set(false);
      },
      error: () => this.notifLoading.set(false),
    });
  }

  /**
   * Click on a notification item.
   * – RESOURCE_SUBMITTED (admin only): fetch the resource and open review modal.
   * – Everything else: navigate to the link normally.
   */
  handleNotifClick(n: HeaderNotification, ev: MouseEvent): void {
    ev.preventDefault();
    this.notifOpen.set(false);

    if (n.type === 'RESOURCE_SUBMITTED' && this.auth.isAdmin()) {
      const match = n.link?.match(/reviewId=(\d+)/);
      const resourceId = match ? Number(match[1]) : null;

      if (resourceId) {
        this.reviewNote.set('');
        this.reviewResource.set(null);
        this.reviewLoading.set(true);
        this.reviewOpen.set(true);

        this.resourcesApi.adminGetById(resourceId).subscribe({
          next: (r) => {
            this.reviewResource.set(r);
            this.reviewLoading.set(false);
          },
          error: () => {
            this.reviewLoading.set(false);
            this.reviewOpen.set(false);
            // Fallback: just navigate
            if (n.link) this.router.navigateByUrl(n.link);
          },
        });
        return;
      }
    }

    // Default navigation
    if (n.link) this.router.navigateByUrl(n.link);
  }

  closeReview(): void {
    this.reviewOpen.set(false);
    this.reviewResource.set(null);
    this.reviewNote.set('');
    this.reviewSubmitting.set(false);
    this.reviewLoading.set(false);
  }

  approveReview(): void {
    const r = this.reviewResource();
    if (!r) return;
    this.reviewSubmitting.set(true);
    this.resourcesApi.process(r.id, { status: 'APPROVED' }).subscribe({
      next: () => {
        this.notifications.requestRefresh();
        this.reloadNotifs();
        this.closeReview();
      },
      error: () => {
        this.reviewSubmitting.set(false);
        this.closeReview();
      },
    });
  }

  rejectReview(): void {
    const r = this.reviewResource();
    if (!r) return;
    const note = this.reviewNote().trim() || undefined;
    this.reviewSubmitting.set(true);
    this.resourcesApi.process(r.id, { status: 'REJECTED', adminNote: note }).subscribe({
      next: () => {
        this.notifications.requestRefresh();
        this.reloadNotifs();
        this.closeReview();
      },
      error: () => {
        this.reviewSubmitting.set(false);
        this.closeReview();
      },
    });
  }

  toggleProfile(): void {
    this.profileOpen.update((v) => !v);
    this.notifOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent): void {
    if (!this.host.nativeElement.contains(ev.target)) {
      this.notifOpen.set(false);
      this.profileOpen.set(false);
      this.adminOpen.set(false);
    }
  }

  openMessages(): void { /* à implémenter */ }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
