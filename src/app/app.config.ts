import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideAuth, getAuth } from '@angular/fire/auth';
import { provideFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from '@angular/fire/firestore';
import { provideStorage, getStorage } from '@angular/fire/storage';
import { routes } from './app.routes';
import { environment } from '../environments/environment';

// Persistent cache: once a collection has been fetched once, repeat visits
// (and offline reads) are served from IndexedDB instantly instead of
// waiting on a fresh round trip to Firestore every single time.
// `persistentMultipleTabManager` keeps that cache in sync across tabs.
const firestoreFactory = () => {
  const app = initializeApp(environment.firebase);
  return initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    // No provideAnimations() — Angular animations are never used anywhere
    // in this app (no `animations:` metadata, no triggers), so it was
    // pure dead weight parsed and executed on every single page load.
    provideFirebaseApp(() => initializeApp(environment.firebase)),
    provideAuth(() => getAuth()),
    provideFirestore(firestoreFactory),
    provideStorage(() => getStorage()),
  ],
};
