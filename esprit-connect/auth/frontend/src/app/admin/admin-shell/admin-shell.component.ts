import { Component, effect, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { UserAdminService } from '../../core/services/user-admin.service';
import { AdminPendingService } from '../../core/services/admin-pending.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss',
})
export class AdminShellComponent implements OnInit {
  private api = inject(UserAdminService);
  private pendingRefresh = inject(AdminPendingService);
  protected i18n = inject(UiI18nService);

  pendingCount = signal(0);

  constructor() {
    effect(() => {
      this.pendingRefresh.version();
      this.refreshPending();
    });
  }

  ngOnInit(): void {
    this.refreshPending();
  }

  refreshPending(): void {
    this.api.getPendingRegistrations().subscribe({
      next: (res) => this.pendingCount.set(res.pendingCount),
      error: () => this.pendingCount.set(0),
    });
  }
}
