import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { hasRouteAccess, UserRole } from '../config/navigation.config';

export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const role = authService.userRole();
  if (!role) {
    return router.createUrlTree(['/login']);
  }

  const allowedRoles = route.data?.['roles'] as UserRole[] | undefined;
  if (allowedRoles && !allowedRoles.includes(role)) {
    return router.createUrlTree(['/dashboard']);
  }

  if (!hasRouteAccess(role, state.url)) {
    return router.createUrlTree(['/dashboard']);
  }

  return true;
};
