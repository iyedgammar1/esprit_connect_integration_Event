import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserAdminService } from '../../core/services/user-admin.service';
import { AdminPendingService } from '../../core/services/admin-pending.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from '../../core/utils/http-error.util';
import type { AccountStatus, UserAdmin } from '../../core/models/user-admin.model';

@Component({
  selector: 'app-user-detail',
  imports: [RouterLink, DatePipe],
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.scss',
})
export class UserDetailComponent {
  private api = inject(UserAdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private pendingRefresh = inject(AdminPendingService);
  protected i18n = inject(UiI18nService);

  /** Demande d'inscription (pas encore dans users). */
  readonly isPendingRequest =
    this.route.snapshot.data['pendingRequest'] === true ||
    this.route.snapshot.routeConfig?.path === 'registration-requests/:id';

  user: UserAdmin | null = null;
  err = '';
  msg = '';
  loading = false;

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(id)) {
      this.err = this.i18n.t('adminInvalidId');
      return;
    }
    const load$ = this.isPendingRequest
      ? this.api.getPendingRequestById(id)
      : this.api.getById(id);
    load$.subscribe({
      next: (u) => (this.user = u),
      error: (e: HttpErrorResponse) => {
        this.err = apiErrorMessage(e, this.i18n.t('adminInvalidId'));
      },
    });
  }

  additionalDegreesList(): { fieldOfStudy: string; institution: string }[] {
    const raw = this.user?.additionalDegrees;
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as { fieldOfStudy: string; institution: string }[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  setStatus(status: AccountStatus): void {
    const u = this.user;
    if (!u || this.isPendingRequest) return;
    this.msg = '';
    this.err = '';
    this.loading = true;
    this.api.updateStatus(u.id, status).subscribe({
      next: (fresh) => {
        this.user = fresh;
        this.loading = false;
        this.msg = this.i18n.t('adminStatusUpdated');
        this.pendingRefresh.notify();
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.err = apiErrorMessage(e, this.i18n.t('adminInvalidId'));
      },
    });
  }

  remove(): void {
    const u = this.user;
    if (!u || this.isPendingRequest || !confirm(this.i18n.t('adminConfirmDelete'))) return;
    this.api.delete(u.id).subscribe({
      next: () => {
        this.pendingRefresh.notify();
        this.router.navigate(['/admin/users']);
      },
      error: (e: HttpErrorResponse) => {
        this.err = apiErrorMessage(e, this.i18n.t('adminInvalidId'));
      },
    });
  }

  approve(): void {
    const u = this.user;
    if (!u) return;
    this.msg = '';
    this.err = '';
    this.loading = true;
    this.api.approve(u.id, this.isPendingRequest).subscribe({
      next: (fresh) => {
        this.loading = false;
        this.msg = this.i18n.t('adminApprovedMsg');
        this.pendingRefresh.notify();
        if (this.isPendingRequest) {
          this.router.navigate(['/admin/users', fresh.id]);
        } else {
          this.user = fresh;
        }
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.err = apiErrorMessage(e, this.i18n.t('adminInvalidId'));
      },
    });
  }

  reject(): void {
    const u = this.user;
    if (!u || !confirm(this.i18n.t('adminConfirmReject'))) return;
    this.msg = '';
    this.err = '';
    this.loading = true;
    this.api.reject(u.id, this.isPendingRequest).subscribe({
      next: () => {
        this.loading = false;
        this.msg = this.i18n.t('adminRejectedMsg');
        this.pendingRefresh.notify();
        this.router.navigate(['/admin/users'], {
          queryParams: { status: 'PENDING_ADMIN_REVIEW' },
        });
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.err = apiErrorMessage(e, this.i18n.t('adminInvalidId'));
      },
    });
  }
}
