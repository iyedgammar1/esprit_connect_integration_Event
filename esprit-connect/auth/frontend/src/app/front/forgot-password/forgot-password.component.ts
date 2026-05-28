import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';

type Step = 'email' | 'code';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  protected i18n = inject(UiI18nService);

  step: Step = 'email';
  maskedEmail = '';
  err = '';
  loading = false;

  emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  codeForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  submitEmail(): void {
    if (this.emailForm.invalid) return;
    this.err = '';
    this.loading = true;
    this.auth.forgotPassword(this.emailForm.controls.email.value).subscribe({
      next: (r) => {
        this.loading = false;
        this.maskedEmail = r.maskedEmail;
        this.step = 'code';
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.err = e.error?.message ?? e.message;
      },
    });
  }

  submitCode(): void {
    if (this.codeForm.invalid) return;
    this.err = '';
    this.loading = true;
    const email = this.emailForm.controls.email.value;
    const code = this.codeForm.controls.code.value;
    this.auth.verifyResetCode(email, code).subscribe({
      next: (r) => {
        this.loading = false;
        this.router.navigate(['/reset-password'], {
          queryParams: { email, token: r.resetToken },
        });
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.err = e.error?.message ?? e.message;
      },
    });
  }

  resend(): void {
    this.step = 'email';
    this.err = '';
    this.codeForm.reset();
  }
}
