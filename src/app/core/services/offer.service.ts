import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { Offer } from '../models/models';

@Injectable({ providedIn: 'root' })
export class OfferService {
  private db = inject(FirestoreHelper);
  private path = 'offers';

  list(activeOnly = true): Observable<Offer[]> {
    const constraints = activeOnly
      ? [where('active', '==', true), orderBy('order')]
      : [orderBy('order')];
    return this.db.list(this.path, constraints);
  }

  create(offer: Omit<Offer, 'id'>): Observable<boolean> {
    return this.db.create(this.path, offer).pipe(map((id) => id !== null));
  }

  update(id: string, offer: Partial<Offer>): Observable<boolean> {
    return this.db.update(this.path, id, offer);
  }

  delete(id: string): Observable<boolean> {
    return this.db.remove(this.path, id);
  }
}
