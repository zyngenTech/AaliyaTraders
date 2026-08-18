import { ApplicationConfig, inject, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideFirebaseApp, initializeApp, FirebaseApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from '@angular/fire/firestore';
import { provideStorage, getStorage } from '@angular/fire/storage';
import { routes } from './app.routes';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    // No provideAnimations() — Angular animations are never used anywhere
    // in this app (no `animations:` metadata, no triggers), so it was
    // pure dead weight parsed and executed on every single page load.

    // Exactly ONE initializeApp() call for the whole app — every other
    // provider below reuses this same app via inject(FirebaseApp) rather
    // than calling initializeApp() again. Calling initializeApp() a
    // second time for the default app is invalid and throws
    // `Firebase: Firebase App named '[DEFAULT]' already exists (app/duplicate-app)`.
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => getAuth()),
    // Persistent cache: once a collection has been fetched once, repeat
    // visits (and offline reads) are served from IndexedDB instantly
    // instead of waiting on a fresh round trip to Firestore every time.
    // `persistentMultipleTabManager` keeps that cache in sync across tabs.
    provideFirestore(() =>
      initializeFirestore(inject(FirebaseApp), {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      }),
    ),
    provideStorage(() => getStorage()),
  ],
};
