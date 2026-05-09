import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserService } from '../services/user.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const userService = inject(UserService);
  const router = inject(Router);

  const hasToken = authService.isLoggedIn();
  const hasUser = !!userService.getCurrentUser();

  if (hasToken && hasUser) {
    return true;
  }

  // Token stale (existe token pero no datos de usuario): limpiar sesión inconsistente
  if (hasToken && !hasUser) {
    authService.logout();
  }

  return router.createUrlTree(['/login']);
};
