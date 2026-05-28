import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn()) {
    return true;
  }
  // Redirige vers le module auth (port 4200) pour la connexion
  window.location.href = `http://localhost:4200/?returnUrl=${encodeURIComponent('http://localhost:4201' + state.url)}`;
  return false;
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAdmin()) {
    return true;
  }
  router.navigate(['/feed']);
  return false;
};

export const externalLoginRedirect: CanActivateFn = () => {
  window.location.href = `http://localhost:4200/?returnUrl=${encodeURIComponent('http://localhost:4201/home')}`;
  return false;
};

export const externalRegisterRedirect: CanActivateFn = () => {
  window.location.href = 'http://localhost:4200/register';
  return false;
};
