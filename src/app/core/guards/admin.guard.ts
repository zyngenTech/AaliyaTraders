import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, getDoc } from '@angular/fire/firestore';
import { from, of } from 'rxjs';
import { catchError, map, switchMap, take } from 'rxjs/operators';

// Mirrors firestore.rules' admin() check: signed in AND an /admins/{uid}
// document exists. Just checking `auth.currentUser` would let any signed-in
// *customer* open the admin shell in the browser (Firestore itself would
// still reject their reads/writes, but they shouldn't see the UI at all).
export const adminGuard: CanActivateFn = () => {
  console.log('[AdminGuard] Checking admin session');
  const auth = inject(Auth);
  const fs = inject(Firestore);
  const router = inject(Router);
  const denied = () => {
    console.warn('[AdminGuard] Sign-in as an admin is required for the admin area');
    return router.createUrlTree(['/admin/login']);
  };

  return authState(auth).pipe(
    take(1),
    switchMap((user) => {
      if (!user) return of(denied());
      return from(getDoc(doc(fs, 'admins', user.uid))).pipe(
        map((snap) => (snap.exists() ? true : denied())),
        catchError((error) => {
          console.error('[AdminGuard] Could not verify admin membership:', error);
          return of(denied());
        }),
      );
    }),
  );
};
