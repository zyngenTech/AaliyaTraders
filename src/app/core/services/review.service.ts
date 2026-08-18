import { Injectable, inject } from '@angular/core';
import { orderBy, where } from '@angular/fire/firestore';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { FirestoreHelper } from './firestore-helper.service';
import { ProductService } from './product.service';
import { Review } from '../models/models';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private db = inject(FirestoreHelper);
  private productsApi = inject(ProductService);
  private path = 'reviews';

  // All reviews for one product, newest first.
  listByProduct(productId: string): Observable<Review[]> {
    return this.db.list(this.path, [where('productId', '==', productId), orderBy('createdAt', 'desc')]);
  }

  // Saves the review, then updates the product's cached rating average and
  // count so product cards/grids don't have to re-read every review just
  // to show a star rating. This is a best-effort read-then-write (not a
  // Firestore transaction) — perfectly fine at this shop's scale, where two
  // customers reviewing the same product in the same instant is very rare.
  add(review: Omit<Review, 'id'>): Observable<boolean> {
    return this.db.create(this.path, review).pipe(
      switchMap((id) => {
        if (!id) return of(false);
        return this.productsApi.get(review.productId).pipe(
          switchMap((product) => {
            const oldCount = product?.ratingCount ?? 0;
            const oldAvg = product?.ratingAvg ?? 0;
            const newCount = oldCount + 1;
            const newAvg = (oldAvg * oldCount + review.rating) / newCount;
            return this.productsApi.update(review.productId, { ratingAvg: newAvg, ratingCount: newCount });
          }),
        );
      }),
      map(() => true),
      catchError((error) => {
        console.error('[ReviewService] Could not save review:', error);
        return of(false);
      }),
    );
  }
}
