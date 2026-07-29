import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export const customerGuard: CanActivateFn = () => {
  console.log('[CustomerGuard] Checking sign-in state');
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.authState$.pipe(
    take(1),
    map((user) => {
      if (user) return true;
      console.warn('[CustomerGuard] Sign-in is required for this page');
      return router.createUrlTree(['/login']);
    }),
  );
};
