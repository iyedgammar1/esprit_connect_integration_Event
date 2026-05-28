import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserAdminService } from '../../core/services/user-admin.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';
import type { PendingRegistrations, UserRegistrationStats } from '../../core/models/registration-stats.model';

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent {
  private api = inject(UserAdminService);
  protected i18n = inject(UiI18nService);

  stats: UserRegistrationStats | null = null;
  pending: PendingRegistrations | null = null;
  err = '';

  constructor() {
    this.api.getStats().subscribe({
      next: (s) => (this.stats = s),
      error: (e: HttpErrorResponse) => {
        this.err = e.error?.message ?? e.message;
      },
    });
    this.api.getPendingRegistrations().subscribe({
      next: (p) => (this.pending = p),
      error: () => {},
    });
  }

  entries(rec: Record<string, number>): { key: string; value: number }[] {
    return Object.entries(rec).map(([key, value]) => ({ key, value }));
  }
}
