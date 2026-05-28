import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from '../../core/utils/http-error.util';
import { ModuleNavigationService } from '../../core/services/module-navigation.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private moduleNavigation = inject(ModuleNavigationService);
  protected i18n = inject(UiI18nService);

  errorMsg = '';
  loading = false;

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) return;
    this.errorMsg = '';
    this.loading = true;
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading = false;
        this.moduleNavigation.goHome();
      },
      error: (e: HttpErrorResponse) => {
        this.loading = false;
        this.errorMsg = apiErrorMessage(e, this.i18n.t('loginFailed'));
      },
    });
  }
}
