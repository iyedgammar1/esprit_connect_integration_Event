import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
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

    /* Gradient overlay: rouge Esprit à gauche, sombre à droite */
    .auth-page::before {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(
        120deg,
        rgba(176,16,21,0.88) 0%,
        rgba(60,5,5,0.78) 35%,
        rgba(0,0,0,0.55) 65%,
        rgba(0,0,0,0.35) 100%
      );
      z-index: 0;
    }

    /* Panel gauche – branding */
    .brand-side {
      position: absolute; left: 0; top: 0; bottom: 0;
      width: 52%; display: flex; flex-direction: column;
      align-items: flex-start; justify-content: center;
      padding: 4rem 4rem; z-index: 1;
    }
    .brand-tagline {
      font-size: 2.9rem; font-weight: 700; color: white;
      line-height: 1.15; margin-bottom: 1.2rem;
      text-shadow: 0 3px 15px rgba(0,0,0,0.4);
    }
    .brand-tagline span { color: #FF6B6B; }
    .brand-sub {
      font-size: 1rem; color: rgba(255,255,255,0.78);
      max-width: 380px; line-height: 1.75; margin-bottom: 2rem;
    }
    .brand-feat {
      display: flex; align-items: center; gap: 12px;
      color: rgba(255,255,255,0.9); font-size: 0.9rem;
      margin-bottom: 0.75rem;
    }
    .brand-feat-icon {
      width: 34px; height: 34px; border-radius: 10px;
      background: rgba(255,255,255,0.15); display: flex;
      align-items: center; justify-content: center;
      flex-shrink: 0; font-size: 0.9rem;
      backdrop-filter: blur(4px);
    }
    .brand-divider {
      width: 60px; height: 3px; background: #ED1C24;
      border-radius: 2px; margin-bottom: 2rem;
    }

    /* Carte glassmorphism */
    .glass-card {
      position: relative; z-index: 2;
      background: rgba(255,255,255,0.10);
      backdrop-filter: blur(28px);
      -webkit-backdrop-filter: blur(28px);
      border: 1px solid rgba(255,255,255,0.22);
      border-radius: 28px;
      padding: 3rem 2.75rem;
      width: 100%; max-width: 430px;
      margin: 1.5rem 3rem 1.5rem 0;
      box-shadow: 0 30px 70px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.18);
      color: white;
    }

    .auth-logo {
      height: 42px; width: auto; object-fit: contain;
      margin-bottom: 2rem; filter: brightness(0) invert(1);
    }
    .card-title {
      font-size: 1.85rem; font-weight: 700; color: white;
      margin: 0 0 6px; letter-spacing: -0.01em;
    }
    .card-sub { color: rgba(255,255,255,0.65); margin-bottom: 2rem; font-size: 0.92rem; }

    /* Champs */
    .field { margin-bottom: 1.25rem; }
    .field label {
      display: block; font-size: 0.75rem; font-weight: 600;
      color: rgba(255,255,255,0.7); margin-bottom: 7px;
      letter-spacing: 0.07em; text-transform: uppercase;
    }
    .input-wrap { position: relative; }
    .input-icon {
      position: absolute; left: 14px; top: 50%;
      transform: translateY(-50%); color: rgba(255,255,255,0.55);
      font-size: 0.95rem; pointer-events: none;
    }
    .input-wrap input {
      width: 100%; padding: 0.78rem 2.8rem 0.78rem 2.8rem;
      background: rgba(255,255,255,0.12);
      border: 1.5px solid rgba(255,255,255,0.22);
      border-radius: 14px; font-size: 0.95rem;
      color: white; outline: none;
      transition: all 0.22s; font-family: inherit;
    }
    .input-wrap input::placeholder { color: rgba(255,255,255,0.38); }
    .input-wrap input:focus {
      border-color: #ED1C24;
      background: rgba(255,255,255,0.18);
      box-shadow: 0 0 0 3px rgba(237,28,36,0.28);
    }
    .pwd-toggle-glass {
      position: absolute; right: 13px; top: 50%; transform: translateY(-50%);
      background: none; border: none; color: rgba(255,255,255,0.55);
      cursor: pointer; font-size: 1rem; padding: 0; line-height: 1;
    }
    .pwd-toggle-glass:hover { color: white; }

    /* Bouton */
    .btn-submit {
      width: 100%; padding: 0.85rem;
      background: #ED1C24; color: white;
      border: none; border-radius: 14px;
      font-size: 1rem; font-weight: 600; letter-spacing: 0.02em;
      cursor: pointer; transition: all 0.2s;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      margin-top: 0.5rem; font-family: inherit;
      box-shadow: 0 6px 20px rgba(237,28,36,0.35);
    }
    .btn-submit:hover:not(:disabled) {
      background: #C61017; transform: translateY(-2px);
      box-shadow: 0 10px 28px rgba(237,28,36,0.45);
    }
    .btn-submit:active:not(:disabled) { transform: translateY(0); }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }

    /* Erreur */
    .error-box {
      background: rgba(237,28,36,0.18); border: 1px solid rgba(237,28,36,0.4);
      border-radius: 10px; padding: 10px 14px; color: white;
      font-size: 0.85rem; margin-bottom: 1rem;
      display: flex; align-items: center; gap: 8px;
    }

    /* Footer */
    .card-footer { text-align: center; margin-top: 1.6rem; color: rgba(255,255,255,0.65); font-size: 0.9rem; }
    .card-footer a { color: white; font-weight: 600; text-decoration: none; border-bottom: 1px solid rgba(255,255,255,0.4); padding-bottom: 1px; }
    .card-footer a:hover { border-color: white; }
    .forgot-link { font-size: 0.82rem; color: rgba(255,255,255,0.65); text-decoration: none; }
    .forgot-link:hover { color: white; }

    /* Séparateur */
    .divider { display: flex; align-items: center; gap: 12px; margin: 1.5rem 0; }
    .divider::before, .divider::after {
      content: ''; flex: 1; height: 1px;
      background: rgba(255,255,255,0.2);
    }
    .divider span { color: rgba(255,255,255,0.45); font-size: 0.8rem; }

    /* Spinner */
    .spinner-sm {
      width: 17px; height: 17px; border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white; border-radius: 50%;
      animation: spin 0.65s linear infinite; display: inline-block; flex-shrink: 0;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    @media(max-width: 991px) {
      .brand-side { display: none !important; }
      .auth-page { justify-content: center; }
      .glass-card { margin: 1.5rem; max-width: 100%; }
    }
  `],
  template: `
    <div class="auth-page" style="background-image:url('assets/background.png')">

      <!-- Panel branding gauche (desktop) -->
      <div class="brand-side d-none d-lg-flex flex-column">
        <img src="assets/logo.png" alt="Esprit"
             style="height:48px;width:auto;filter:brightness(0) invert(1);margin-bottom:3rem" />
        <div class="brand-tagline">
          Bienvenue sur<br><span>Esprit</span> Connect
        </div>
        <div class="brand-divider"></div>
        <p class="brand-sub">
          La plateforme sociale officielle de la communauté Esprit.<br>
          Partagez, connectez, et évoluez ensemble.
        </p>
        <div class="brand-feat">
          <div class="brand-feat-icon"><i class="bi bi-people-fill"></i></div>
          Réseau étudiants, alumni & recruteurs
        </div>
        <div class="brand-feat">
          <div class="brand-feat-icon"><i class="bi bi-chat-heart-fill"></i></div>
          Publications & réactions en temps réel
        </div>
        <div class="brand-feat">
          <div class="brand-feat-icon"><i class="bi bi-briefcase-fill"></i></div>
          Opportunités professionnelles exclusives
        </div>
      </div>

      <!-- Carte glassmorphism -->
      <div class="glass-card">

        <img src="assets/logo.png" alt="Esprit" class="auth-logo" />

        <h2 class="card-title">Bon retour !</h2>
        <p class="card-sub">Connectez-vous à votre espace Esprit</p>

        <form (ngSubmit)="login()">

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
              <input [type]="showPwd ? 'text' : 'password'" placeholder="••••••••"
                     [(ngModel)]="password" name="password" required />
              <button type="button" class="pwd-toggle-glass" (click)="showPwd = !showPwd" tabindex="-1">
                <i class="bi" [ngClass]="showPwd ? 'bi-eye-slash' : 'bi-eye'"></i>
              </button>
            </div>
          </div>

          <div class="d-flex justify-content-end mb-3">
            <a href="#" class="forgot-link" onclick="return false">Mot de passe oublié ?</a>
          </div>

          <div class="error-box" *ngIf="error">
            <i class="bi bi-exclamation-circle-fill"></i> {{ error }}
          </div>

          <button type="submit" class="btn-submit" [disabled]="loading">
            <span *ngIf="loading" class="spinner-sm"></span>
            <span>{{ loading ? 'Connexion en cours…' : 'Se connecter' }}</span>
            <i *ngIf="!loading" class="bi bi-arrow-right"></i>
          </button>

        </form>

        <div class="divider"><span>ou</span></div>

        <p class="card-footer">
          Pas encore de compte ?
          <a routerLink="/register">S'inscrire maintenant</a>
        </p>
      </div>

    </div>
  `
})
export class LoginComponent {
  email = '';
  password = '';
  error = '';
  loading = false;
  showPwd = false;

  constructor(private auth: AuthService, private router: Router) {}

  login(): void {
    this.loading = true;
    this.error = '';
    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => this.router.navigate(['/feed']),
      error: () => {
        this.error = 'Email ou mot de passe incorrect';
        this.loading = false;
      }
    });
  }
}
