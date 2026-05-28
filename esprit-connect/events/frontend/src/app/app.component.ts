import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { ModuleNavigationService } from './services/module-navigation.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterModule, CommonModule],
  template: `
    <div class="ec-read-progress"></div>

    <nav class="ec-navbar d-flex align-items-center px-3 px-md-4 gap-3">
      <a class="nav-brand me-2" routerLink="/events">
        <img src="assets/logo.png" alt="Esprit" style="height:36px;width:auto;object-fit:contain" />
      </a>

      <div class="flex-grow-1"></div>

      <button class="btn-dark-toggle" (click)="toggleDark()" [title]="isDark ? 'Mode clair' : 'Mode sombre'">
        <i class="bi" [ngClass]="isDark ? 'bi-sun-fill' : 'bi-moon-stars-fill'"></i>
      </button>

      <button class="event-bell" title="Notifications">
        <i class="bi bi-bell-fill"></i>
      </button>

      <div class="d-flex align-items-center gap-2" *ngIf="nav.isLoggedIn()">
        <a href="javascript:void(0)" style="text-decoration:none;display:flex;align-items:center;gap:8px" (click)="nav.goSocial('/profile')">
          <div class="ec-avatar ec-avatar-md" [ngClass]="nav.avatarClass()">
            {{ nav.avatarInitial() }}
          </div>
          <div class="d-none d-md-flex flex-column lh-1">
            <span class="nav-username">{{ nav.displayName() }}</span>
            <span class="nav-role-badge mt-1">{{ nav.role() }}</span>
          </div>
        </a>
        <button class="btn-logout" (click)="nav.logout()">
          <i class="bi bi-box-arrow-right"></i>
          <span class="d-none d-lg-inline">Déconnexion</span>
        </button>
      </div>
    </nav>

    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    .ec-read-progress { position:fixed; top:0; left:0; height:3px; width:0; background:#ED1C24; z-index:300; }
    .ec-navbar { background:#fff; box-shadow:0 1px 0 #e2e8f0; height:60px; position:sticky; top:0; z-index:200; }
    .nav-brand { font-size:1.05rem; font-weight:700; color:#1e293b; text-decoration:none; display:flex; align-items:center; gap:10px; }
    .nav-username { font-size:0.875rem; font-weight:600; color:#1e293b; }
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
    .btn-logout i { font-size:16px; }
    .btn-logout:hover { background:#fee2e2; color:#ef4444; border-color:#fecaca; }
    .btn-dark-toggle,
    .event-bell {
      width:42px; height:42px; border:0; border-radius:50%;
      display:flex; align-items:center; justify-content:center;
      background:#f1f5f9; color:#475569; cursor:pointer;
      transition:background .15s, color .15s;
    }
    .btn-dark-toggle { background:transparent; width:34px; height:34px; }
    body.dark .btn-dark-toggle { color:rgba(255,255,255,0.50); }
    body.dark .btn-dark-toggle:hover { background:rgba(255,255,255,0.08); color:#fbbf24; }
    .btn-dark-toggle:hover,
    .event-bell:hover { background:#e2e8f0; color:#1e293b; }
    .btn-dark-toggle i,
    .event-bell i { font-size:1rem; line-height:1; }
  `]
})
export class AppComponent implements OnInit {
  isDark = false;

  constructor(public nav: ModuleNavigationService) {}

  ngOnInit(): void {
    this.nav.initFromUrlParams();
    this.isDark = localStorage.getItem('esp_dark') === '1';
    document.body.classList.toggle('dark', this.isDark);
  }

  toggleDark(): void {
    this.isDark = !this.isDark;
    document.body.classList.toggle('dark', this.isDark);
    localStorage.setItem('esp_dark', this.isDark ? '1' : '0');
  }
}
