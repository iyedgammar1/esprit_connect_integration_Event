import { Injectable, signal } from '@angular/core';

/** Notifies admin shell / dashboard when pending registration count may have changed. */
@Injectable({ providedIn: 'root' })
export class AdminPendingService {
  private tick = signal(0);
  readonly version = this.tick.asReadonly();

  notify(): void {
    this.tick.update((v) => v + 1);
  }
}
