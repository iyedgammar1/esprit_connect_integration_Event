import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserAdminService } from '../../core/services/user-admin.service';
import { AdminPendingService } from '../../core/services/admin-pending.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from '../../core/utils/http-error.util';
import type { AccountStatus, UserAdmin } from '../../core/models/user-admin.model';

@Component({
  selector: 'app-users-list',
  imports: [RouterLink, FormsModule],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.scss',
})
export class UsersListComponent {
  private api = inject(UserAdminService);
  private route = inject(ActivatedRoute);
  private pendingRefresh = inject(AdminPendingService);
  protected i18n = inject(UiI18nService);

  users: UserAdmin[] = [];
  page = 0;
  size = 10;
  totalPages = 0;
  totalElements = 0;
  filter: AccountStatus | '' = '';
  err = '';
  actionLoadingId: number | null = null;

  constructor() {
    const status = this.route.snapshot.queryParamMap.get('status') as AccountStatus | null;
    if (status) {
      this.filter = status;
    }
    this.load();
  }

  load(): void {
    this.err = '';
    const st = this.filter === '' ? undefined : (this.filter as AccountStatus);
    this.api.list(this.page, this.size, st).subscribe({
      next: (p) => {
        this.users = p.content;
        this.totalPages = p.totalPages;
        this.totalElements = p.totalElements;
      },
      error: (e: HttpErrorResponse) => {
        this.err = apiErrorMessage(e, e.message);
      },
    });
  }

  setFilter(value: string): void {
    this.filter = value as AccountStatus | '';
    this.page = 0;
    this.load();
  }

  prev(): void {
    if (this.page > 0) {
      this.page--;
      this.load();
    }
  }

  next(): void {
    if (this.page < this.totalPages - 1) {
      this.page++;
      this.load();
    }
  }

  approve(u: UserAdmin, ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.actionLoadingId = u.id;
    this.api.approve(u.id, u.registrationRequest === true).subscribe({
      next: () => {
        this.actionLoadingId = null;
        this.pendingRefresh.notify();
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.actionLoadingId = null;
        this.err = apiErrorMessage(e, e.message);
      },
    });
  }

  reject(u: UserAdmin, ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    if (!confirm(this.i18n.t('adminConfirmReject'))) return;
    this.actionLoadingId = u.id;
    this.api.reject(u.id, u.registrationRequest === true).subscribe({
      next: () => {
        this.actionLoadingId = null;
        this.pendingRefresh.notify();
        this.load();
      },
      error: (e: HttpErrorResponse) => {
        this.actionLoadingId = null;
        this.err = apiErrorMessage(e, e.message);
      },
    });
  }
}
