import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import type { ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import type { RoleName } from '../models/user-admin.model';

function collectRoles(route: ActivatedRouteSnapshot): RoleName[] | undefined {
  let r: ActivatedRouteSnapshot | null = route;
  while (r) {
    const roles = r.data['roles'] as RoleName[] | undefined;
    if (roles?.length) {
      return roles;
    }
    r = r.parent;
  }
  return undefined;
}

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const allowed = collectRoles(route);
  if (!allowed?.length) {
    return true;
  }
  const role = auth.user()?.role;
  if (role && allowed.includes(role)) {
    return true;
  }
  router.navigate(['/profile']);
  return false;
};
