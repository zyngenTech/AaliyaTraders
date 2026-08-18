import { Injectable, inject } from '@angular/core';
import { Timestamp, arrayUnion, orderBy, where } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { FirestoreHelper } from './firestore-helper.service';
import { Order, OrderStatus } from '../models/models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private db = inject(FirestoreHelper);
  private path = 'orders';

  // Fetch every order once and emit it as a plain array. (Admin dashboard.)
  list(): Observable<Order[]> {
    return this.db.list(this.path, [orderBy('createdAt', 'desc')]);
  }

  // Fetch a single order by its Firestore document id.
  // Used by the order confirmation / order details page. Emits null if it
  // doesn't exist or the call fails.
  get(id: string): Observable<Order | null> {
    return this.db.get(this.path, id);
  }

  // All orders placed by a logged-in customer ("My Orders" page).
  myOrders(uid: string): Observable<Order[]> {
    return this.db.list(this.path, [where('userId', '==', uid), orderBy('createdAt', 'desc')]);
  }

  // Emits the new order's Firestore document id on success, or null on failure
  // (a toast is already shown either way). The caller uses this id to route
  // straight to the order-view / order-status page.
  create(order: Order): Observable<string | null> {
    return this.db.create(this.path, order);
  }

  // Changes the order's current status AND appends a timestamped entry to
  // its history, so the customer-facing timeline can show a real time and
  // date for each step (plus an optional note from the store) rather than
  // just the current status. Uses a client-side Timestamp.now() instead of
  // serverTimestamp() because Firestore doesn't allow that sentinel inside
  // an array element.
  updateStatus(id: string, status: OrderStatus, note?: string): Observable<boolean> {
    const event = note ? { status, at: Timestamp.now(), note } : { status, at: Timestamp.now() };
    return this.db.update(this.path, id, { status, statusHistory: arrayUnion(event) });
  }
}
