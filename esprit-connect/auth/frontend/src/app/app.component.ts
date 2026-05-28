import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, merge, of } from 'rxjs';
import { AuthService } from './core/services/auth.service';
import { UiI18nService } from './core/services/ui-i18n.service';
import { ModuleNavigationService } from './core/services/module-navigation.service';
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  protected auth = inject(AuthService);
  protected i18n = inject(UiI18nService);
  private moduleNavigation = inject(ModuleNavigationService);
  private router = inject(Router);

  private currentPath = toSignal(
    merge(
      of(this.router.url.split('?')[0]),
      this.router.events.pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        map((e) => e.urlAfterRedirects.split('?')[0]),
      ),
    ),
    { initialValue: '/' },
  );

  /** Page d'accueil marketing : barre globale masquée pour laisser le hero plein écran */
  protected showAppShell = computed(() => this.currentPath() !== '/');

  /** Zone principale sans gouttière sur la landing */
  protected mainLanding = computed(() => this.currentPath() === '/');

  /** Inscription : fond gris plein largeur, sans gouttière du <main> */
  protected mainRegister = computed(() => this.currentPath() === '/register');

  /** Masquer Connexion / Inscription dans l'en-tête pendant le parcours d'inscription */
  protected hideAuthNav = computed(() => this.currentPath() === '/register');

  constructor() {
    effect(() => {
      const path = this.currentPath();
      if (this.auth.loggedIn() && (path.startsWith('/admin') || path.startsWith('/profile'))) {
        this.moduleNavigation.goHome();
      }
    });
  }

  protected openModule(module: 'social' | 'mentoring' | 'resources' | 'events'): void {
    this.moduleNavigation.open(module);
  }
}
