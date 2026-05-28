import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

type ModuleTarget = 'social' | 'mentoring' | 'resources' | 'events';

@Injectable({ providedIn: 'root' })
export class ModuleNavigationService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  goHome(): void {
    this.open('social');
  }

  open(module: ModuleTarget): void {
    const token = this.auth.getAccessToken();
    if (!token) {
      void this.router.navigate(['/login']);
      return;
    }

    const params = this.buildSessionParams(token);
    if (module === 'social') {
      params.set('returnUrl', '/home');
      window.location.href = `http://127.0.0.1:4201/sso?${params.toString()}`;
      return;
    }
    if (module === 'mentoring') {
      params.set('returnUrl', '/mentoring');
      window.location.href = `http://127.0.0.1:4201/sso?${params.toString()}`;
      return;
    }
    if (module === 'resources') {
      window.location.href = `http://127.0.0.1:4203/?${params.toString()}`;
      return;
    }

    window.location.href = `http://127.0.0.1:4204/events?${params.toString()}`;
  }

  private buildSessionParams(token: string): URLSearchParams {
    const user = this.auth.user();
    const role = user?.role ?? 'STUDENT';
    const email = user?.email ?? '';
    const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || email;
    const userId = String(user?.id ?? '');

    return new URLSearchParams({
      token,
      role,
      email,
      fullName,
      userId,
      user: JSON.stringify({ id: userId, userId, role, email, fullName }),
    });
  }
}
