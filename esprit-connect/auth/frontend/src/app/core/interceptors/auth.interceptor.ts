import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

function isAuthPublicUrl(url: string): boolean {
  const u = url.toLowerCase();
  return (
    u.includes('/auth/login') ||
    u.includes('/auth/register') ||
    u.includes('/auth/refresh') ||
    u.includes('/auth/forgot-password') ||
    u.includes('/auth/verify-reset-code') ||
    u.includes('/auth/reset-password') ||
    u.includes('/auth/verify-email') ||
    u.includes('/auth/linkedin') ||
    u.includes('/locations/suggest') ||
    u.includes('/auth/linkedin/registration-draft') ||
    u.includes('/auth/verify-registration-email') ||
    u.includes('/auth/request-registration-email') ||
    u.includes('/auth/retrieve-registration-draft')
  );
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const publicUrl = isAuthPublicUrl(req.url);
  const token = auth.getAccessToken();

  const outgoing = !publicUrl && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(outgoing).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401 || publicUrl || !auth.getRefreshToken()) {
        return throwError(() => err);
      }
      return auth.refreshAccessToken().pipe(
        switchMap((newAccess) =>
          next(
            req.clone({
              setHeaders: { Authorization: `Bearer ${newAccess}` },
            }),
          ),
        ),
        catchError((refreshErr) => throwError(() => refreshErr)),
      );
    }),
  );
};
