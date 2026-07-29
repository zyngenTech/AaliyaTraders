import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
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

  updateStatus(id: string, status: OrderStatus): Observable<boolean> {
    return this.db.update(this.path, id, { status });
  }
}
