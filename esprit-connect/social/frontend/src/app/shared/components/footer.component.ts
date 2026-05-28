import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule],
  styles: [`
    .ec-footer {
      background:#fff; border-top:1px solid #e2e8f0;
      padding:32px 0 20px; margin-top:48px; color:#64748b; font-size:0.875rem;
    }
    :host-context(body.dark) .ec-footer { background:#0f172a; border-top-color:#1e293b; color:#94a3b8; }
    .ec-footer-grid { display:grid; gap:24px; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); }
    .ec-footer h6 { color:#1e293b; font-weight:700; font-size:0.85rem; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:12px; }
    :host-context(body.dark) .ec-footer h6 { color:#e2e8f0; }
    .ec-footer a { color:inherit; text-decoration:none; display:block; padding:4px 0; transition:color 0.15s; }
    .ec-footer a:hover { color:#ED1C24; }
    .ec-footer-brand { display:flex; align-items:center; gap:10px; margin-bottom:12px; font-weight:700; color:#1e293b; }
    :host-context(body.dark) .ec-footer-brand { color:#e2e8f0; }
    .ec-footer-brand img { height:32px; width:auto; }
    .ec-footer-bottom {
      border-top:1px solid #e2e8f0; margin-top:24px; padding-top:16px;
      display:flex; flex-wrap:wrap; gap:12px; justify-content:space-between; align-items:center;
    }
    :host-context(body.dark) .ec-footer-bottom { border-top-color:#1e293b; }
    .ec-social { display:flex; gap:10px; }
    .ec-social a {
      width:34px; height:34px; border-radius:50%;
      display:inline-flex; align-items:center; justify-content:center;
      background:#f1f5f9; color:#64748b; padding:0;
    }
    .ec-social a:hover { background:#ED1C24; color:#fff; }
    :host-context(body.dark) .ec-social a { background:#1e293b; color:#94a3b8; }
  `],
  template: `
    <footer class="ec-footer">
      <div class="container">
        <div class="ec-footer-grid">
          <div>
            <div class="ec-footer-brand">
              <img src="assets/logo.png" alt="Esprit" />
              <span>Esprit Social</span>
            </div>
            <p class="mb-0">Le réseau de la communauté Esprit : étudiants, alumni, recruteurs.</p>
          </div>
          <div>
            <h6>Plateforme</h6>
            <a routerLink="/feed">Fil d'actualité</a>
            <a routerLink="/members">Membres</a>
            <a routerLink="/my-posts">Mes publications</a>
            <a routerLink="/bookmarks">Mes favoris</a>
            <a routerLink="/search">Recherche</a>
          </div>
          <div>
            <h6>Compte</h6>
            <a routerLink="/profile">Profil</a>
            <a routerLink="/login">Connexion</a>
            <a routerLink="/register">Inscription</a>
          </div>
          <div>
            <h6>Esprit</h6>
            <a href="https://esprit.tn" target="_blank" rel="noopener">esprit.tn</a>
            <a href="mailto:contact@esprit.tn">contact&#64;esprit.tn</a>
          </div>
        </div>

        <div class="ec-footer-bottom">
          <span>© {{ year }} Esprit Social — Tous droits réservés.</span>
          <div class="ec-social">
            <a href="#" aria-label="Facebook"><i class="bi bi-facebook"></i></a>
            <a href="#" aria-label="LinkedIn"><i class="bi bi-linkedin"></i></a>
            <a href="#" aria-label="Instagram"><i class="bi bi-instagram"></i></a>
            <a href="#" aria-label="YouTube"><i class="bi bi-youtube"></i></a>
          </div>
        </div>
      </div>
    </footer>
  `
})
export class FooterComponent {
  year = new Date().getFullYear();
}
