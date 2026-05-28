import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  protected i18n = inject(UiI18nService);

  msg = '';
  err = '';
  loading = false;
  private email = '';
  private resetToken = '';

  form = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });

  constructor() {
    this.route.queryParamMap.subscribe((q) => {
      this.email = q.get('email') ?? '';
      this.resetToken = q.get('token') ?? '';
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    const { newPassword, confirmPassword } = this.form.getRawValue();
    if (newPassword !== confirmPassword) {
      this.err = this.i18n.t('regPasswordMismatch');
      return;
    }
    this.msg = '';
    this.err = '';
    this.loading = true;
    this.auth.resetPassword(this.email, this.resetToken, newPassword).subscribe({
      next: (r) => {
        this.loading = false;
        this.msg = r.message;
        setTimeout(() => this.router.navigate(['/login']), 2500);
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.err = e.error?.message ?? e.message;
      },
    });
  }
}
