import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

const MAIN_APP_LOGIN = 'http://localhost:4201/login';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.getAccessToken()) return true;
  window.location.href = MAIN_APP_LOGIN;
  return false;
};
