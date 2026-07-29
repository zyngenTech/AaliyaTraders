import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { Product } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private db = inject(FirestoreHelper);
  private path = 'products';

  // Fetch the list of products once and emit it as a plain array.
  // Never errors on the subscriber — FirestoreHelper already shows a toast
  // and logs the exact error to the console on failure.
  list(activeOnly = true): Observable<Product[]> {
    const constraints = activeOnly
      ? [where('active', '==', true), orderBy('createdAt', 'desc')]
      : [orderBy('createdAt', 'desc')];
    return this.db.list(this.path, constraints);
  }

  // Fetch a single product once. Emits null if it doesn't exist or the call fails.
  get(id: string): Observable<Product | null> {
    return this.db.get(this.path, id);
  }

  // Emits true on success, false on failure (a toast is already shown either way).
  create(product: Omit<Product, 'id'>): Observable<boolean> {
    return this.db.create(this.path, product).pipe(map((id) => id !== null));
  }

  update(id: string, product: Partial<Product>): Observable<boolean> {
    return this.db.update(this.path, id, product);
  }

  delete(id: string): Observable<boolean> {
    return this.db.remove(this.path, id);
  }
}
