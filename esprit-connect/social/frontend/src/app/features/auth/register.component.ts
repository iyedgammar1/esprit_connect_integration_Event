import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    :host { display:block; }

    .auth-page {
      min-height: 100vh;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      background-size: cover;
      background-position: center;
      background-repeat: no-repeat;
      overflow: hidden;
    }
    .auth-page::before {
      content: '';
      position: absolute; inset: 0;
      background: linear-gradient(
        120deg,
        rgba(176,16,21,0.88) 0%,
        rgba(60,5,5,0.78) 35%,
        rgba(0,0,0,0.55) 65%,
        rgba(0,0,0,0.35) 100%
      );
      z-index: 0;
    }

    .brand-side {
      position: absolute; left: 0; top: 0; bottom: 0;
      width: 50%; display: flex; flex-direction: column;
      align-items: flex-start; justify-content: center;
      padding: 4rem; z-index: 1;
    }
    .brand-tagline {
      font-size: 2.7rem; font-weight: 700; color: white;
      line-height: 1.2; margin-bottom: 1.2rem;
      text-shadow: 0 3px 15px rgba(0,0,0,0.4);
    }
    .brand-tagline span { color: #FF6B6B; }
    .brand-sub { font-size: 0.98rem; color: rgba(255,255,255,0.78); max-width:360px; line-height:1.75; margin-bottom:2rem; }
    .brand-role {
      display: flex; align-items: center; gap: 12px;
      background: rgba(255,255,255,0.1); border-radius: 12px;
      padding: 10px 14px; margin-bottom: 0.65rem;
      backdrop-filter: blur(4px); border: 1px solid rgba(255,255,255,0.12);
    }
    .role-icon {
      width: 36px; height: 36px; border-radius: 10px;
      background: rgba(237,28,36,0.3); display: flex;
      align-items: center; justify-content: center; flex-shrink: 0;
      color: white; font-size: 0.95rem;
    }
    .role-text strong { display:block; font-size:0.88rem; color:white; font-weight:600; }
    .role-text span { font-size:0.78rem; color:rgba(255,255,255,0.65); }
    .brand-divider { width:60px; height:3px; background:#ED1C24; border-radius:2px; margin-bottom:2rem; }

    .glass-card {
      position: relative; z-index: 2;
      background: rgba(255,255,255,0.10);
      backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px);
      border: 1px solid rgba(255,255,255,0.22);
      border-radius: 28px; padding: 2.5rem 2.5rem;
      width: 100%; max-width: 430px;
      margin: 1.5rem 3rem 1.5rem 0;
      box-shadow: 0 30px 70px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.18);
      color: white;
    }

    .auth-logo { height:38px; width:auto; object-fit:contain; margin-bottom:1.6rem; filter:brightness(0) invert(1); }
    .card-title { font-size:1.7rem; font-weight:700; color:white; margin:0 0 4px; letter-spacing:-0.01em; }
    .card-sub { color:rgba(255,255,255,0.65); margin-bottom:1.75rem; font-size:0.9rem; }

    .field { margin-bottom:1.1rem; }
    .field label { display:block; font-size:0.73rem; font-weight:600; color:rgba(255,255,255,0.7); margin-bottom:6px; letter-spacing:0.07em; text-transform:uppercase; }
    .input-wrap { position:relative; }
    .input-icon { position:absolute; left:14px; top:50%; transform:translateY(-50%); color:rgba(255,255,255,0.55); font-size:0.95rem; pointer-events:none; }
    .input-wrap input, .input-wrap select {
      width:100%; padding:0.72rem 1rem 0.72rem 2.8rem;
      background:rgba(255,255,255,0.12);
      border:1.5px solid rgba(255,255,255,0.22);
      border-radius:12px; font-size:0.92rem;
      color:white; outline:none;
      transition:all 0.2s; font-family:inherit;
    }
    .input-wrap select option { background:#2d0a0b; color:white; }
    .input-wrap input::placeholder { color:rgba(255,255,255,0.38); }
    .input-wrap input:focus, .input-wrap select:focus {
      border-color:#ED1C24;
      background:rgba(255,255,255,0.18);
      box-shadow:0 0 0 3px rgba(237,28,36,0.25);
    }
    .pwd-toggle-glass {
      position:absolute; right:13px; top:50%; transform:translateY(-50%);
      background:none; border:none; color:rgba(255,255,255,0.55);
      cursor:pointer; font-size:1rem; padding:0; line-height:1;
    }
    .pwd-toggle-glass:hover { color:white; }

    .btn-submit {
      width:100%; padding:0.82rem;
      background:#ED1C24; color:white;
      border:none; border-radius:14px;
      font-size:0.98rem; font-weight:600; letter-spacing:0.02em;
      cursor:pointer; transition:all 0.2s;
      display:flex; align-items:center; justify-content:center; gap:8px;
      margin-top:0.5rem; font-family:inherit;
      box-shadow:0 6px 20px rgba(237,28,36,0.35);
    }
    .btn-submit:hover:not(:disabled) { background:#C61017; transform:translateY(-2px); box-shadow:0 10px 28px rgba(237,28,36,0.45); }
    .btn-submit:disabled { opacity:0.6; cursor:not-allowed; }

    .error-box {
      background:rgba(237,28,36,0.18); border:1px solid rgba(237,28,36,0.4);
      border-radius:10px; padding:10px 14px; color:white;
      font-size:0.85rem; margin-bottom:1rem;
      display:flex; align-items:center; gap:8px;
    }

    .card-footer { text-align:center; margin-top:1.4rem; color:rgba(255,255,255,0.65); font-size:0.9rem; }
    .card-footer a { color:white; font-weight:600; text-decoration:none; border-bottom:1px solid rgba(255,255,255,0.4); padding-bottom:1px; }
    .card-footer a:hover { border-color:white; }

    .spinner-sm {
      width:17px; height:17px; border:2px solid rgba(255,255,255,0.3);
      border-top-color:white; border-radius:50%;
      animation:spin 0.65s linear infinite; display:inline-block; flex-shrink:0;
    }
    @keyframes spin { to { transform:rotate(360deg); } }

    @media(max-width:991px) {
      .brand-side { display:none !important; }
      .auth-page { justify-content:center; }
      .glass-card { margin:1.5rem; max-width:100%; }
    }
  `],
  template: `
    <div class="auth-page" style="background-image:url('assets/background.png')">

      <!-- Branding gauche (desktop) -->
      <div class="brand-side d-none d-lg-flex flex-column">
        <img src="assets/logo.png" alt="Esprit"
             style="height:46px;width:auto;filter:brightness(0) invert(1);margin-bottom:2.5rem" />
        <div class="brand-tagline">
          Rejoignez la<br>communauté<br><span>Esprit</span>
        </div>
        <div class="brand-divider"></div>
        <p class="brand-sub">Créez votre compte et intégrez un réseau de milliers d'étudiants, alumni et professionnels.</p>
        <div class="brand-role">
          <div class="role-icon"><i class="bi bi-mortarboard-fill"></i></div>
          <div class="role-text">
            <strong>Étudiant</strong>
            <span>Partagez votre parcours académique</span>
          </div>
        </div>
        <div class="brand-role">
          <div class="role-icon"><i class="bi bi-award-fill"></i></div>
          <div class="role-text">
            <strong>Alumni</strong>
            <span>Restez connecté à votre réseau Esprit</span>
          </div>
        </div>
        <div class="brand-role">
          <div class="role-icon"><i class="bi bi-briefcase-fill"></i></div>
          <div class="role-text">
            <strong>Recruteur</strong>
            <span>Découvrez les talents Esprit</span>
          </div>
        </div>
      </div>

      <!-- Carte glassmorphism -->
      <div class="glass-card">
        <img src="assets/logo.png" alt="Esprit" class="auth-logo" />

        <h2 class="card-title">Créer un compte</h2>
        <p class="card-sub">Rejoignez la communauté Esprit dès aujourd'hui</p>

        <form (ngSubmit)="register()">

          <div class="field">
            <label>Nom complet</label>
            <div class="input-wrap">
              <span class="input-icon"><i class="bi bi-person"></i></span>
              <input type="text" placeholder="Prénom Nom"
                     [(ngModel)]="fullName" name="fullName" required minlength="2" />
            </div>
          </div>

          <div class="field">
            <label>Adresse email</label>
            <div class="input-wrap">
              <span class="input-icon"><i class="bi bi-envelope"></i></span>
              <input type="email" placeholder="votre@esprit.tn"
                     [(ngModel)]="email" name="email" required />
            </div>
          </div>

          <div class="field">
            <label>Mot de passe</label>
            <div class="input-wrap">
              <span class="input-icon"><i class="bi bi-lock"></i></span>
              <input [type]="showPwd ? 'text' : 'password'" placeholder="Minimum 8 caractères"
                     [(ngModel)]="password" name="password" required minlength="8" />
              <button type="button" class="pwd-toggle-glass" (click)="showPwd = !showPwd" tabindex="-1">
                <i class="bi" [ngClass]="showPwd ? 'bi-eye-slash' : 'bi-eye'"></i>
              </button>
            </div>
          </div>

          <div class="field">
            <label>Rôle</label>
            <div class="input-wrap">
              <span class="input-icon"><i class="bi bi-person-badge"></i></span>
              <select [(ngModel)]="role" name="role" style="padding-left:2.8rem">
                <option value="STUDENT">🎓 Étudiant</option>
                <option value="ALUMNI">🏆 Alumni</option>
                <option value="RECRUITER">💼 Recruteur</option>
              </select>
            </div>
          </div>

          <div class="error-box" *ngIf="error">
            <i class="bi bi-exclamation-circle-fill"></i> {{ error }}
          </div>

          <button type="submit" class="btn-submit" [disabled]="loading">
            <span *ngIf="loading" class="spinner-sm"></span>
            <span>{{ loading ? 'Création en cours…' : 'Créer mon compte' }}</span>
            <i *ngIf="!loading" class="bi bi-arrow-right"></i>
          </button>

        </form>

        <p class="card-footer">
          Déjà un compte ?
          <a routerLink="/login">Se connecter</a>
        </p>
      </div>

    </div>
  `
})
export class RegisterComponent {
  fullName = '';
  email = '';
  password = '';
  role = 'STUDENT';
  error = '';
  loading = false;
  showPwd = false;

  constructor(private auth: AuthService, private router: Router) {}

  register(): void {
    this.loading = true;
    this.error = '';
    this.auth.register({
      fullName: this.fullName,
      email: this.email,
      password: this.password,
      role: this.role
    }).subscribe({
      next: () => this.router.navigate(['/feed']),
      error: err => {
        this.error = err.error?.error || 'Erreur lors de l\'inscription';
        this.loading = false;
      }
    });
  }
}
