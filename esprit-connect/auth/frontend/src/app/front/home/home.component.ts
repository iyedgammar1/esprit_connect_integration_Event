import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from '../../core/utils/http-error.util';
import { afterNextRender, Component, ElementRef, HostListener, inject, NgZone, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { LangSwitcherComponent } from '../../shared/lang-switcher/lang-switcher.component';
import { environment } from '../../../environments/environment';
import { ModuleNavigationService } from '../../core/services/module-navigation.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, ReactiveFormsModule, LangSwitcherComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly moduleNavigation = inject(ModuleNavigationService);

  protected auth = inject(AuthService);
  protected i18n = inject(UiI18nService);

  protected signInPanelOpen = signal(false);
  protected joinModalOpen = signal(false);
  protected infoDialog = signal<{ title: string; body: string } | null>(null);
  protected featuresVisible = signal(false);
  protected recentJobsVisible = signal(false);
  protected landingTailVisible = signal(false);

  /** Grille 2×8 avatars (portraits de démonstration). */
  protected readonly joinAvatarIds = Array.from({ length: 16 }, (_, i) => i + 1);

  readonly footerYear = new Date().getFullYear();

  protected loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected loginErrorMsg = '';
  protected loginLoading = false;

  constructor() {
    afterNextRender(() => {
      const showAll = () => {
        this.featuresVisible.set(true);
        this.recentJobsVisible.set(true);
        this.landingTailVisible.set(true);
      };

      if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
        showAll();
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        showAll();
        return;
      }

      const observe = (selector: string, onIntersect: () => void) => {
        const el = this.host.nativeElement.querySelector(selector) as HTMLElement | null;
        if (!el) {
          onIntersect();
          return;
        }
        const io = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                this.ngZone.run(onIntersect);
                io.disconnect();
                break;
              }
            }
          },
          { root: null, rootMargin: '80px 0px 0px 0px', threshold: 0 },
        );
        io.observe(el);
      };

      observe('.features', () => this.featuresVisible.set(true));
      observe('.recent-jobs', () => this.recentJobsVisible.set(true));
      observe('.landing-tail', () => this.landingTailVisible.set(true));
    });
  }

  joinAvatarUrl(id: number): string {
    return `https://i.pravatar.cc/128?u=${id + 200}`;
  }

  getStartedLink(): string {
    if (!this.auth.loggedIn()) return '/register';
    return this.auth.isAdmin() ? '/admin' : '/profile';
  }

  openChatInfo(): void {
    this.infoDialog.set({ title: this.i18n.t('chatTitle'), body: this.i18n.t('chatBody') });
  }

  openTrustInfo(): void {
    this.infoDialog.set({ title: this.i18n.t('trustTitle'), body: this.i18n.t('trustBody') });
  }

  closeDialog(): void {
    this.infoDialog.set(null);
  }

  toggleSignInPanel(): void {
    this.signInPanelOpen.update((v) => {
      const next = !v;
      if (!next) {
        this.loginErrorMsg = '';
        this.loginLoading = false;
      }
      return next;
    });
    this.joinModalOpen.set(false);
  }

  closeSignInPanel(): void {
    this.signInPanelOpen.set(false);
    this.loginErrorMsg = '';
    this.loginLoading = false;
  }

  submitSignIn(): void {
    if (this.loginForm.invalid) return;
    this.loginErrorMsg = '';
    this.loginLoading = true;
    this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.loginLoading = false;
        this.closeSignInPanel();
        this.moduleNavigation.goHome();
      },
      error: (e: HttpErrorResponse) => {
        this.loginLoading = false;
        this.loginErrorMsg = apiErrorMessage(e, this.i18n.t('loginFailed'));
      },
    });
  }

  goForgotPassword(): void {
    this.closeSignInPanel();
    void this.router.navigate(['/forgot-password']);
  }

  continueSignInVia(provider: 'linkedin' | 'google' | 'apple'): void {
    this.closeSignInPanel();
    if (provider === 'linkedin') {
      window.location.href = `${environment.apiUrl}/auth/linkedin?intent=login`;
      return;
    }
    void this.router.navigate(['/login'], { queryParams: { via: provider } });
  }

  openJoinModal(): void {
    this.signInPanelOpen.set(false);
    this.joinModalOpen.set(true);
  }

  closeJoinModal(): void {
    this.joinModalOpen.set(false);
  }

  continueJoinVia(provider: 'linkedin' | 'google' | 'apple' | 'email'): void {
    this.closeJoinModal();
    if (provider === 'linkedin') {
      void this.router.navigate(['/register'], { queryParams: { via: 'linkedin' } });
      return;
    }
    void this.router.navigate(['/register'], { queryParams: { via: provider } });
  }

  goLoginFromJoin(): void {
    this.closeJoinModal();
    void this.router.navigate(['/login']);
  }

  @HostListener('document:keydown', ['$event'])
  onDocKeydown(ev: KeyboardEvent): void {
    if (ev.key !== 'Escape') return;
    if (this.joinModalOpen()) {
      this.closeJoinModal();
      return;
    }
    if (this.signInPanelOpen()) {
      this.closeSignInPanel();
      return;
    }
    if (this.infoDialog()) {
      this.closeDialog();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent): void {
    const t = ev.target as HTMLElement;
    if (!t.closest('.signin-wrap')) {
      if (this.signInPanelOpen()) {
        this.closeSignInPanel();
      }
    }
  }
}
