import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterModule],
  styles: [`
    .nf-wrap {
      min-height: calc(100vh - 60px);
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding:40px 20px; text-align:center;
    }
    .nf-code {
      font-size:8rem; font-weight:800; line-height:1;
      background:linear-gradient(135deg,#ED1C24,#C61017);
      -webkit-background-clip:text; background-clip:text; color:transparent;
      letter-spacing:-0.04em;
    }
    .nf-title { font-size:1.75rem; font-weight:700; color:#1e293b; margin:8px 0 12px; }
    .nf-text { color:#64748b; max-width:480px; margin:0 auto 28px; }
    :host-context(body.dark) .nf-title { color:#e2e8f0; }
    :host-context(body.dark) .nf-text { color:#94a3b8; }
    .nf-actions { display:flex; gap:12px; flex-wrap:wrap; justify-content:center; }
    .btn-primary-ec {
      background:#ED1C24; color:#fff; border:none; padding:10px 22px;
      border-radius:8px; font-weight:600; text-decoration:none; transition:0.15s;
    }
    .btn-primary-ec:hover { background:#C61017; color:#fff; }
    .btn-outline-ec {
      background:transparent; border:1.5px solid #e2e8f0; color:#1e293b;
      padding:9px 22px; border-radius:8px; font-weight:600; text-decoration:none;
    }
    .btn-outline-ec:hover { background:#f8fafc; }
    :host-context(body.dark) .btn-outline-ec { border-color:#334155; color:#e2e8f0; }
    :host-context(body.dark) .btn-outline-ec:hover { background:#1e293b; }
  `],
  template: `
    <div class="nf-wrap">
      <div class="nf-code">404</div>
      <h1 class="nf-title">Page introuvable</h1>
      <p class="nf-text">
        La page que vous cherchez n'existe pas ou a été déplacée.
        Retournez à l'accueil ou explorez le fil d'actualité.
      </p>
      <div class="nf-actions">
        <a routerLink="/feed" class="btn-primary-ec">
          <i class="bi bi-house-fill me-2"></i>Retour au fil
        </a>
        <a routerLink="/home" class="btn-outline-ec">
          <i class="bi bi-arrow-left me-2"></i>Accueil
        </a>
      </div>
    </div>
  `
})
export class NotFoundComponent {}
