import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map, shareReplay, tap } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { Category } from '../models/models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private db = inject(FirestoreHelper);
  private path = 'categories';

  // Same reasoning as ProductService — Home, Products, Categories, and
  // Admin all ask for this list independently; share one request instead
  // of each triggering its own Firestore read.
  private listCache = new Map<boolean, Observable<Category[]>>();

  // Fetch the list of categories once and emit it as a plain array.
  list(activeOnly = true): Observable<Category[]> {
    let cached = this.listCache.get(activeOnly);
    if (!cached) {
      const constraints = activeOnly ? [where('active', '==', true), orderBy('name')] : [orderBy('name')];
      cached = this.db.list(this.path, constraints).pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.listCache.set(activeOnly, cached);
    }
    return cached;
  }

  // Emits true on success, false on failure (a toast is already shown either way).
  create(category: Omit<Category, 'id'>): Observable<boolean> {
    return this.db.create(this.path, category).pipe(
      map((id) => id !== null),
      tap((ok) => ok && this.listCache.clear()),
    );
  }

  update(id: string, category: Partial<Category>): Observable<boolean> {
    return this.db.update(this.path, id, category).pipe(tap((ok) => ok && this.listCache.clear()));
  }

  delete(id: string): Observable<boolean> {
    return this.db.remove(this.path, id).pipe(tap((ok) => ok && this.listCache.clear()));
  }
}
