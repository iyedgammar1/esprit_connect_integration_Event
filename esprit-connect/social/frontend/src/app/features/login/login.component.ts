import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo">
          <img src="assets/logo.png" alt="Esprit Connect" style="height:48px;width:auto" />
        </div>
        <h1 class="login-title">Connexion</h1>
        <p class="login-sub">Bienvenue sur Esprit Connect</p>

        <div *ngIf="error" class="login-error">{{ error }}</div>

        <form (ngSubmit)="submit()" #f="ngForm">
          <div class="login-field">
            <label for="email">Adresse email</label>
            <input
              id="email" type="email" name="email"
              [(ngModel)]="email" required autocomplete="email"
              placeholder="prenom.nom@esprit.tn" />
          </div>
          <div class="login-field">
            <label for="password">Mot de passe</label>
            <input
              id="password" type="password" name="password"
              [(ngModel)]="password" required autocomplete="current-password"
              placeholder="••••••••" />
          </div>
          <button type="submit" class="login-btn" [disabled]="loading">
            {{ loading ? 'Connexion…' : 'Se connecter' }}
          </button>
        </form>

        <p class="login-footer">
          Pas encore de compte ?
          <a href="http://localhost:4200/register" target="_self">S'inscrire</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
      padding: 1rem;
    }
    .login-card {
      background: #fff; border-radius: 20px; box-shadow: 0 8px 32px rgba(15,23,42,.1);
      padding: 2.5rem 2rem; width: 100%; max-width: 420px; text-align: center;
    }
    .login-logo { margin-bottom: 1.25rem; }
    .login-title { font-size: 1.5rem; font-weight: 700; color: #1e293b; margin: 0 0 .3rem; }
    .login-sub { color: #64748b; font-size: .9rem; margin: 0 0 1.75rem; }
    .login-error {
      background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca;
      border-radius: 10px; padding: .75rem 1rem; font-size: .875rem; margin-bottom: 1rem;
    }
    .login-field { text-align: left; margin-bottom: 1.25rem; }
    .login-field label { display: block; font-size: .8rem; font-weight: 600; color: #475569; margin-bottom: .4rem; }
    .login-field input {
      display: block; width: 100%; box-sizing: border-box;
      border: 1.5px solid #e2e8f0; border-radius: 10px;
      padding: .65rem 1rem; font-size: .95rem; outline: none;
      transition: border-color .15s;
    }
    .login-field input:focus { border-color: #ED1C24; }
    .login-btn {
      width: 100%; padding: .8rem; border: none; border-radius: 10px;
      background: #ED1C24; color: #fff; font-size: .95rem; font-weight: 700;
      cursor: pointer; transition: background .15s; margin-top: .5rem;
    }
    .login-btn:hover:not(:disabled) { background: #C61017; }
    .login-btn:disabled { opacity: .65; cursor: not-allowed; }
    .login-footer { font-size: .875rem; color: #64748b; margin-top: 1.5rem; }
    .login-footer a { color: #ED1C24; font-weight: 600; text-decoration: none; }
    .login-footer a:hover { text-decoration: underline; }
  `]
})
export class LoginComponent {
  email = '';
  password = '';
  loading = false;
  error = '';
  private returnUrl = '/home';

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/home';
  }

  submit(): void {
    if (!this.email || !this.password) {
      this.error = 'Veuillez remplir tous les champs.';
      return;
    }
    this.loading = true;
    this.error = '';
    this.authService.login({ email: this.email, password: this.password }).subscribe({
      next: () => this.router.navigateByUrl(this.returnUrl),
      error: (err) => {
        this.loading = false;
        this.error = err?.error?.message || 'Échec de la connexion. Vérifiez vos identifiants.';
      }
    });
  }
}
