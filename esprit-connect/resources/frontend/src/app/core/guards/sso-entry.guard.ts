import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

const MAIN_APP_LOGIN = 'http://localhost:4201/login';

export const ssoEntryGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const urlToken = route.queryParamMap.get('token');
  if (urlToken) {
    auth.initFromSso(
      urlToken,
      route.queryParamMap.get('role'),
      route.queryParamMap.get('email'),
      route.queryParamMap.get('fullName'),
    );
  }

  const token = auth.getAccessToken();
  if (!token) {
    window.location.href = MAIN_APP_LOGIN;
    return false;
  }
  const role = auth.user()?.role ?? auth.decodeRoleFromToken();
  const target = role === 'ROLE_ADMIN' ? '/admin/resources' : '/user/resources';
  router.navigateByUrl(target);
  return false;
};
