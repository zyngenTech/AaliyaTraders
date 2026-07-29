import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { Category } from '../models/models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private db = inject(FirestoreHelper);
  private path = 'categories';

  // Fetch the list of categories once and emit it as a plain array.
  list(activeOnly = true): Observable<Category[]> {
    const constraints = activeOnly ? [where('active', '==', true), orderBy('name')] : [orderBy('name')];
    return this.db.list(this.path, constraints);
  }

  // Emits true on success, false on failure (a toast is already shown either way).
  create(category: Omit<Category, 'id'>): Observable<boolean> {
    return this.db.create(this.path, category).pipe(map((id) => id !== null));
  }

  update(id: string, category: Partial<Category>): Observable<boolean> {
    return this.db.update(this.path, id, category);
  }

  delete(id: string): Observable<boolean> {
    return this.db.remove(this.path, id);
  }
}
