import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-verify-email',
  imports: [RouterLink],
  templateUrl: './verify-email.component.html',
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);

  email = signal('');
  token = signal('');
  state = signal<'pending' | 'verifying' | 'success' | 'error'>('pending');
  message = signal('');
  loading = signal(false);

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const t = params.get('token');
    const e = params.get('email');
    if (e) this.email.set(e);
    if (t) {
      this.token.set(t);
      this.verify(t);
    }
  }

  verify(token: string): void {
    this.state.set('verifying');
    this.loading.set(true);
    this.auth.verifyEmail(token).subscribe({
      next: () => {
        this.state.set('success');
        this.loading.set(false);
        this.message.set('Votre email a été vérifié. Votre inscription est en cours de validation par un administrateur.');
      },
      error: (e: HttpErrorResponse) => {
        this.state.set('error');
        this.loading.set(false);
        this.message.set(e.error?.message ?? 'Lien de vérification invalide ou expiré.');
      },
    });
  }

  resend(): void {
    // This would call a resend endpoint; for now show a console message
    console.info('Resend verification email for', this.email());
  }
}
