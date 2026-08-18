import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  FirestoreError,
  QueryConstraint,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { Observable, defer, from } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { NotificationService } from './notification.service';

// This plays the same role as a "RequestHelper" for a REST backend:
// every screen calls ONE of these methods, gets back an Observable of
// plain data, and never has to write its own try/catch or show its own
// error toast. Every call is wired through RxJS `Observable` so the rest
// of the app can `.subscribe()` to it exactly like any other HTTP call.
@Injectable({ providedIn: 'root' })
export class FirestoreHelper {
  private fs = inject(Firestore);
  private note = inject(NotificationService);
  private router = inject(Router);

  // The Firestore SDK throws a SYNCHRONOUS error if any field value is
  // `undefined` (e.g. a guest order's `userId`, which is undefined when
  // no one is signed in) — this drops those keys entirely before writing,
  // which is exactly what Firestore does anyway for a genuinely-missing field.
  private clean(data: any): any {
    const out: any = {};
    for (const key of Object.keys(data)) {
      if (data[key] !== undefined) out[key] = data[key];
    }
    return out;
  }

  // Fetch a whole collection. Pass `where(...)`, `orderBy(...)` etc. as constraints.
  list(path: string, constraints: QueryConstraint[] = []): Observable<any[]> {
    console.log(`[FirestoreHelper] GET list ${path}`);
    const ref = collection(this.fs, path);
    const q = constraints.length ? query(ref, ...constraints) : ref;
    return from(getDocs(q)).pipe(
      map((snapshot) => snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
      catchError((error) => this.handleError(error, `GET list ${path}`, [])),
    );
  }

  // Fetch a single document by id. Emits null if it doesn't exist or the call fails.
  get(path: string, id: string): Observable<any | null> {
    console.log(`[FirestoreHelper] GET one ${path}/${id}`);
    return from(getDoc(doc(this.fs, path, id))).pipe(
      map((snapshot) => (snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null)),
      catchError((error) => this.handleError(error, `GET one ${path}/${id}`, null)),
    );
  }

  // Create a new document with an auto-generated id. Emits the new id, or null on failure.
  // `defer(...)` delays building the write until subscribe time AND catches any
  // synchronous throw from the SDK call itself, turning it into a proper
  // Observable error instead of an uncaught exception that would otherwise
  // abort the caller before its `.subscribe()` ever ran.
  create(path: string, data: any): Observable<string | null> {
    console.log(`[FirestoreHelper] POST ${path}`);
    return defer(() =>
      from(
        addDoc(collection(this.fs, path), {
          ...this.clean(data),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      ),
    ).pipe(
      map((ref) => ref.id),
      catchError((error) => this.handleError(error, `POST ${path}`, null)),
    );
  }

  // Create or fully overwrite a document at a known id.
  // `merge = true` upserts (creates it the first time, reuses/updates the
  // SAME document every time after) — this is how "save profile" works.
  set(path: string, id: string, data: any, merge = false): Observable<boolean> {
    console.log(`[FirestoreHelper] PUT ${path}/${id}${merge ? ' (merge)' : ''}`);
    return defer(() =>
      from(
        setDoc(
          doc(this.fs, path, id),
          { ...this.clean(data), updatedAt: serverTimestamp() },
          { merge },
        ),
      ),
    ).pipe(
      map(() => true),
      catchError((error) => this.handleError(error, `PUT ${path}/${id}`, false)),
    );
  }

  // Update part of an existing document.
  update(path: string, id: string, data: any): Observable<boolean> {
    console.log(`[FirestoreHelper] PATCH ${path}/${id}`);
    return defer(() =>
      from(updateDoc(doc(this.fs, path, id), { ...this.clean(data), updatedAt: serverTimestamp() })),
    ).pipe(
      map(() => true),
      catchError((error) => this.handleError(error, `PATCH ${path}/${id}`, false)),
    );
  }

  // Delete a document.
  remove(path: string, id: string): Observable<boolean> {
    console.log(`[FirestoreHelper] DELETE ${path}/${id}`);
    return defer(() => from(deleteDoc(doc(this.fs, path, id)))).pipe(
      map(() => true),
      catchError((error) => this.handleError(error, `DELETE ${path}/${id}`, false)),
    );
  }

  // One place that logs the EXACT error (code, message, full object) to the
  // console for developers, decides what toast to show the user, and then
  // returns a safe fallback value so the calling Observable still completes.
  private handleError<T>(error: FirestoreError, context: string, fallback: T): Observable<T> {
    // Full detail for developers — code, message and the raw error object.
    console.error(`[FirestoreHelper] Request failed → ${context}`);
    console.error(`[FirestoreHelper] error.code: ${error?.code ?? 'unknown'}`);
    console.error(`[FirestoreHelper] error.message: ${error?.message ?? String(error)}`);
    console.error('[FirestoreHelper] raw error object:', error);

    if (error?.code === 'permission-denied') {
      // Only treat this as "your admin session expired" when the failing
      // request happened INSIDE the admin area. A permission-denied on a
      // customer-facing read (reviews, products, etc.) is almost always
      // a Firestore rules issue, not a random shopper's admin session
      // timing out — redirecting them to /admin/login would be wrong.
      if (this.router.url.startsWith('/admin')) {
        sessionStorage.clear();
        this.router.navigate(['/admin/login']);
        this.note.show('Your session has expired. Please sign in again.', 'danger');
      } else {
        this.note.show('This content could not be loaded right now.', 'danger');
      }
    } else if (error?.code === 'unavailable') {
      this.note.show('The server is unreachable right now. Please try again.', 'danger');
    } else if (error?.code === 'not-found') {
      this.note.show('The requested item could not be found.', 'danger');
    } else {
      this.note.show(error?.message || 'Something went wrong. Please try again.', 'danger');
    }

    return new Observable<T>((subscriber) => {
      subscriber.next(fallback);
      subscriber.complete();
    });
  }
}
