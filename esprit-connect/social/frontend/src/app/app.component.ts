import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from './core/services/auth.service';
import { ToastService, Toast } from './core/services/toast.service';
import { NotificationBellComponent } from './shared/components/notification-bell.component';
import { AiChatbotComponent } from './shared/components/ai-chatbot.component';
import { AiSummaryModalComponent } from './shared/components/ai-summary-modal.component';
import { FooterComponent } from './shared/components/footer.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, NotificationBellComponent, AiChatbotComponent, AiSummaryModalComponent, FooterComponent],
  styles: [`
    .ec-navbar { background:#fff; box-shadow:0 1px 0 #e2e8f0; height:60px; position:sticky; top:0; z-index:200; }
    .nav-brand { font-size:1.05rem; font-weight:700; color:var(--text,#1e293b); text-decoration:none; display:flex; align-items:center; gap:10px; }
    .nav-brand-icon {
      width:36px; height:36px;
      background:linear-gradient(135deg,#ED1C24,#C61017);
      border-radius:10px; display:flex; align-items:center; justify-content:center;
      color:white; font-size:1rem; flex-shrink:0;
    }
    .nav-username { font-size:0.875rem; font-weight:600; color:var(--text,#1e293b); }
    .nav-role-badge {
      font-size:0.65rem; font-weight:600;
      background:#FFF5F5; color:#ED1C24;
      padding:2px 7px; border-radius:4px; text-transform:uppercase; letter-spacing:0.04em;
    }
    .btn-logout {
      background:transparent; border:1px solid #e2e8f0; border-radius:8px;
      padding:5px 12px; color:#64748b; font-size:0.85rem; cursor:pointer;
      transition:all 0.15s; display:flex; align-items:center; gap:6px;
    }
    .btn-logout:hover { background:#fee2e2; color:#ef4444; border-color:#fecaca; }
    .btn-nav-login {
      text-decoration:none; padding:6px 16px;
      border:1.5px solid #e2e8f0; border-radius:8px;
      color:var(--text,#1e293b); font-size:0.875rem; font-weight:500; transition:all 0.15s;
    }
    .btn-nav-login:hover { background:var(--bg-2,#f8fafc); color:var(--text,#1e293b); }
    .btn-nav-register {
      text-decoration:none; padding:6px 16px;
      background:#ED1C24; border-radius:8px;
      color:white; font-size:0.875rem; font-weight:600; transition:all 0.15s;
    }
    .btn-nav-register:hover { background:#C61017; color:white; }
  `],
  template: `
    <!-- ===== Barre de progression ===== -->
    <div class="ec-read-progress" [style.width]="scrollProgress + '%'"></div>

    <!-- ===== Toast Container ===== -->
    <div class="ec-toast-wrap">
      <div *ngFor="let t of toasts"
           class="ec-toast"
           [ngClass]="{'ec-toast-s': t.type==='success', 'ec-toast-e': t.type==='error', 'ec-toast-i': t.type==='info'}"
           (click)="dismissToast(t.id)">
        <i class="bi"
           [ngClass]="{'bi-check-circle-fill': t.type==='success',
                       'bi-exclamation-circle-fill': t.type==='error',
                       'bi-info-circle-fill': t.type==='info'}"></i>
        {{ t.message }}
        <i class="bi bi-x ms-auto" style="opacity:0.5;font-size:0.85rem"></i>
      </div>
    </div>

    <!-- ===== Navbar ===== -->
    <nav *ngIf="showNavbar" class="ec-navbar d-flex align-items-center px-3 px-md-4 gap-3">
      <a class="nav-brand me-2" routerLink="/feed">
        <img src="assets/logo.png" alt="Esprit" style="height:36px;width:auto;object-fit:contain" />
      </a>

      <div class="flex-grow-1"></div>

      <!-- Dark mode -->
      <button class="btn-dark-toggle" (click)="toggleDark()" [title]="isDark ? 'Mode clair' : 'Mode sombre'">
        <i class="bi" [ngClass]="isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'"></i>
      </button>

      <!-- Admin menu (toujours visible si admin) -->
      <div *ngIf="auth.isLoggedIn() && auth.isAdmin()" class="dropdown">
        <button class="btn-logout dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
          <i class="bi bi-shield-lock-fill"></i>
          <span class="d-none d-md-inline">Admin</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><a class="dropdown-item" routerLink="/admin/users"><i class="bi bi-people-fill me-2"></i>Utilisateurs</a></li>
          <li><a class="dropdown-item" routerLink="/admin/stats"><i class="bi bi-bar-chart-fill me-2"></i>Statistiques</a></li>
          <li><a class="dropdown-item" routerLink="/admin/reports"><i class="bi bi-shield-fill me-2"></i>Modération</a></li>
        </ul>
      </div>

      <!-- Notifications -->
      <app-notification-bell *ngIf="auth.isLoggedIn()"></app-notification-bell>

      <!-- User section -->
      <div class="d-flex align-items-center gap-2">
        <ng-container *ngIf="auth.isLoggedIn(); else guestLinks">
          <a routerLink="/profile" style="text-decoration:none;display:flex;align-items:center;gap:8px">
            <div class="ec-avatar ec-avatar-md" [ngClass]="'av-' + (auth.getCurrentUser()?.fullName?.charAt(0)?.toLowerCase() || 'u')">
              {{ auth.getCurrentUser()?.fullName?.charAt(0) }}
            </div>
            <div class="d-none d-md-flex flex-column lh-1">
              <span class="nav-username">{{ auth.getCurrentUser()?.fullName }}</span>
              <span class="nav-role-badge mt-1">{{ auth.getCurrentUser()?.role }}</span>
            </div>
          </a>
          <button class="btn-logout" (click)="auth.logout()">
            <i class="bi bi-box-arrow-right"></i>
            <span class="d-none d-lg-inline">Déconnexion</span>
          </button>
        </ng-container>
        <ng-template #guestLinks>
          <a class="btn-nav-login" routerLink="/login">Connexion</a>
          <a class="btn-nav-register" routerLink="/register">S'inscrire</a>
        </ng-template>
      </div>
    </nav>

    <main>
      <router-outlet></router-outlet>
    </main>

    <!-- ===== Footer ===== -->
    <app-footer *ngIf="showNavbar"></app-footer>

    <!-- ===== Scroll to Top ===== -->
    <button *ngIf="showScrollTop && showNavbar"
            class="ec-scroll-top"
            (click)="scrollTop()"
            title="Revenir en haut">
      <i class="bi bi-chevron-up"></i>
    </button>

    <!-- ===== AI Assistant (global) ===== -->
    <app-ai-chatbot *ngIf="showNavbar"></app-ai-chatbot>

    <!-- ===== AI Summary Modal (global, escapes post-card transform) ===== -->
    <app-ai-summary-modal></app-ai-summary-modal>

    <!-- ===== Mobile Bottom Navigation ===== -->
    <nav *ngIf="showNavbar && auth.isLoggedIn()" class="ec-mob-nav">
      <a class="ec-mob-nav-item" routerLink="/feed"
         routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}">
        <i class="bi bi-house-fill"></i><span>Accueil</span>
      </a>
      <a class="ec-mob-nav-item" routerLink="/profile" routerLinkActive="active">
        <i class="bi bi-person-circle"></i><span>Profil</span>
      </a>
      <a class="ec-mob-nav-item" routerLink="/my-posts" routerLinkActive="active">
        <i class="bi bi-journal-text"></i><span>Mes posts</span>
      </a>
      <a *ngIf="auth.isAdmin()" class="ec-mob-nav-item" routerLink="/admin/reports" routerLinkActive="active">
        <i class="bi bi-shield-fill"></i><span>Admin</span>
      </a>
      <button class="ec-mob-nav-item" (click)="auth.logout()">
        <i class="bi bi-box-arrow-right"></i><span>Sortir</span>
      </button>
    </nav>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  showNavbar = true;
  showScrollTop = false;
  scrollProgress = 0;
  isDark = false;
  toasts: Toast[] = [];
  private sub?: Subscription;

  constructor(
    public auth: AuthService,
    private router: Router,
    private toastSvc: ToastService
  ) {}

  ngOnInit(): void {
    this.isDark = localStorage.getItem('esp_dark') === '1';
    if (this.isDark) document.body.classList.add('dark');

    const authRoutes = ['/login', '/register'];
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      this.showNavbar = !authRoutes.some(r => e.url.startsWith(r));
    });
    this.showNavbar = !authRoutes.some(r => this.router.url.startsWith(r));

    this.sub = this.toastSvc.toasts$.subscribe(t => {
      this.toasts.push(t);
      setTimeout(() => this.dismissToast(t.id), 3500);
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  @HostListener('window:scroll')
  onScroll(): void {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    this.scrollProgress = docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0;
    this.showScrollTop = scrollTop > 300;
  }

  scrollTop(): void { window.scrollTo({ top: 0, behavior: 'smooth' }); }

  toggleDark(): void {
    this.isDark = !this.isDark;
    document.body.classList.toggle('dark', this.isDark);
    localStorage.setItem('esp_dark', this.isDark ? '1' : '0');
  }

  dismissToast(id: number): void {
    this.toasts = this.toasts.filter(t => t.id !== id);
  }
}
