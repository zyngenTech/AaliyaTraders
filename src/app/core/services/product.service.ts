import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map, shareReplay, tap } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { Product } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private db = inject(FirestoreHelper);
  private path = 'products';

  // Home, Products, and Admin each ask for this same list independently —
  // cache the in-flight/completed request per `activeOnly` variant so
  // hopping between pages in one visit reuses it instead of re-querying
  // Firestore. Still a single one-time read under the hood (no live
  // listener) — just shared across whoever asks for it.
  private listCache = new Map<boolean, Observable<Product[]>>();

  // Fetch the list of products once and emit it as a plain array.
  // Never errors on the subscriber — FirestoreHelper already shows a toast
  // and logs the exact error to the console on failure.
  list(activeOnly = true): Observable<Product[]> {
    let cached = this.listCache.get(activeOnly);
    if (!cached) {
      const constraints = activeOnly
        ? [where('active', '==', true), orderBy('createdAt', 'desc')]
        : [orderBy('createdAt', 'desc')];
      cached = this.db.list(this.path, constraints).pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.listCache.set(activeOnly, cached);
    }
    return cached;
  }

  // Fetch a single product once. Emits null if it doesn't exist or the call fails.
  // Deliberately NOT cached — product detail only calls this for the one
  // product the customer actually opened, so there's nothing to reuse.
  get(id: string): Observable<Product | null> {
    return this.db.get(this.path, id);
  }

  // Emits true on success, false on failure (a toast is already shown either way).
  create(product: Omit<Product, 'id'>): Observable<boolean> {
    return this.db.create(this.path, product).pipe(
      map((id) => id !== null),
      tap((ok) => ok && this.listCache.clear()),
    );
  }

  update(id: string, product: Partial<Product>): Observable<boolean> {
    return this.db.update(this.path, id, product).pipe(tap((ok) => ok && this.listCache.clear()));
  }

  delete(id: string): Observable<boolean> {
    return this.db.remove(this.path, id).pipe(tap((ok) => ok && this.listCache.clear()));
  }
}
