import { Injectable, inject } from '@angular/core';
import {
  Auth,
  AuthError,
  GoogleAuthProvider,
  User,
  authState,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from '@angular/fire/auth';
import { Observable, from } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);

  // Live stream of the signed-in user (or null). Components/guards subscribe
  // to this instead of polling `auth.currentUser`. `shareReplay(1)` means
  // every new subscriber immediately gets the latest known value.
  readonly authState$: Observable<User | null> = authState(this.auth).pipe(shareReplay(1));

  get currentUser(): User | null {
    return this.auth.currentUser;
  }

  // --- Admin sign-in (used by the /admin area) ---

  login(email: string, password: string): Observable<void> {
    console.log('[AuthService] Signing in admin');
    return from(signInWithEmailAndPassword(this.auth, email, password)).pipe(
      map(() => undefined),
      catchError((error) => this.logAndRethrow(error, 'admin login')),
    );
  }

  // --- Customer sign-in / sign-up (used by /login and /register) ---

  customerLogin(email: string, password: string): Observable<User> {
    console.log('[AuthService] Signing in customer');
    return from(signInWithEmailAndPassword(this.auth, email, password)).pipe(
      map((credential) => credential.user),
      catchError((error) => this.logAndRethrow(error, 'customer login')),
    );
  }

  customerRegister(name: string, email: string, password: string): Observable<User> {
    console.log('[AuthService] Registering customer');
    return from(createUserWithEmailAndPassword(this.auth, email, password)).pipe(
      map((credential) => credential.user),
      // Give the auth account a display name right away.
      map((user) => {
        updateProfile(user, { displayName: name }).catch((error) =>
          console.error('[AuthService] Could not set display name', error),
        );
        return user;
      }),
      catchError((error) => this.logAndRethrow(error, 'customer registration')),
    );
  }

  // Sign in (or sign up, on first use) with a Google account.
  // `isNewUser` tells the caller whether to save a fresh profile document
  // or just let the customer continue to their existing one.
  googleLogin(): Observable<{ user: User; isNewUser: boolean }> {
    console.log('[AuthService] Signing in with Google');
    const provider = new GoogleAuthProvider();
    return from(signInWithPopup(this.auth, provider)).pipe(
      map((credential) => ({
        user: credential.user,
        isNewUser: getAdditionalUserInfo(credential)?.isNewUser ?? false,
      })),
      catchError((error) => this.logAndRethrow(error, 'Google sign-in')),
    );
  }

  logout(): Observable<void> {
    console.log('[AuthService] Signing out');
    return from(signOut(this.auth)).pipe(catchError((error) => this.logAndRethrow(error, 'sign-out')));
  }

  // Logs the EXACT Firebase Auth error (code + message + raw object) for
  // developers, then re-throws so the calling component can show the
  // right message to the user and stop its own loading state.
  private logAndRethrow(error: AuthError, context: string): Observable<never> {
    console.error(`[AuthService] Request failed → ${context}`);
    console.error(`[AuthService] error.code: ${error?.code ?? 'unknown'}`);
    console.error(`[AuthService] error.message: ${error?.message ?? String(error)}`);
    console.error('[AuthService] raw error object:', error);
    throw error;
  }
}

// A wrong password and a blocked API key look identical from inside a
// .subscribe({ error }) handler unless something maps the Firebase error
// code to the right words — without this, callers were telling customers
// "Invalid email or password" for outage-type failures (a misconfigured
// API key restriction, a network drop, rate limiting) that have nothing to
// do with what they typed, which sends them off re-typing a password that
// was never wrong.
export function authErrorMessage(error: AuthError | null | undefined): string {
  switch (error?.code) {
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    default:
      if (error?.code?.startsWith('auth/requests-from-referer-')) {
        return "Sign-in isn't available from this site right now. Please try again shortly.";
      }
      return 'Sign-in failed. Please try again.';
  }
}
