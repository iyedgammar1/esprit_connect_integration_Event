import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;
  readonly isAdmin = this.auth.isAdmin;
  readonly resourcesLink = computed(() => (this.auth.isAdmin() ? '/admin/resources' : '/user/resources'));

  openMenus: Record<string, boolean> = {};

  toggleMenu(key: string): void {
    this.openMenus[key] = !this.openMenus[key];
  }

  /** Retourne à l'app Social (port 4201). */
  goSocial(path: string = '/feed'): void {
    window.location.href = `http://localhost:4201${path}`;
  }

  goEvents(path: string = '/events'): void {
    const params = this.buildModuleSessionParams();
    window.location.href = `http://localhost:4204${path}?${params.toString()}`;
  }

  getAvatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  private buildModuleSessionParams(): URLSearchParams {
    const token = this.auth.getAccessToken() ?? '';
    const user = this.auth.user();
    const role = user?.role?.replace('ROLE_', '') ?? 'STUDENT';
    const email = user?.email ?? '';
    const fullName = user?.displayName ?? email;
    const userId = String(user?.id ?? '');
    return new URLSearchParams({
      token,
      role,
      email,
      fullName,
      userId,
      user: JSON.stringify({ role, email, fullName, userId })
    });
  }
}
