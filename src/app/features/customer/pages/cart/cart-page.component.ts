import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { forkJoin } from 'rxjs';
import { ImgSizePipe } from '../../../../shared/img-size.pipe';
import { CartService } from '../../../../core/services/cart.service';
import { ProductService } from '../../../../core/services/product.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CartItem } from '../../../../core/models/models';
import { discountPercent } from '../../../../core/utils/product.util';

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe, ImgSizePipe],
  templateUrl: './cart-page.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class CartPageComponent implements OnInit {
  readonly cart = inject(CartService);
  readonly discountPercent = discountPercent;
  private productsApi = inject(ProductService);
  private note = inject(NotificationService);

  get delivery(): number {
    if (this.cart.subtotal <= 0) return 0;
    return this.cart.subtotal > 300 ? 0 : 30;
  }

  // Real, data-backed saving — not a fabricated discount: the standard
  // delivery charge is ₹30, waived once the order crosses ₹300.
  get deliverySavings(): number {
    return this.cart.subtotal > 300 ? 30 : 0;
  }

  get total(): number {
    return this.cart.subtotal + this.delivery;
  }

  // Cart items keep a cached `stock` figure from whenever they were added —
  // it can go stale if the shop's stock changed since. Re-check the live
  // figure for every item on load and trim quantities down if needed, so a
  // customer never checks out with more than is actually available.
  ngOnInit(): void {
    if (!this.cart.items.length) return;
    const ids = this.cart.items.map((item) => item.id);
    forkJoin(ids.map((id) => this.productsApi.get(id))).subscribe({
      next: (products) => {
        let anyReduced = false;
        products.forEach((product) => {
          if (!product) return;
          if (this.cart.syncStock(product.id, product.stock)) anyReduced = true;
        });
        if (anyReduced) {
          this.note.show('Some items had less stock than in your cart — quantities were adjusted.', 'danger');
        }
      },
      error: (error) => console.error('[CartPageComponent] Could not refresh stock:', error),
    });
  }

  increase(item: CartItem): void {
    if (this.cart.change(item.id, 1) === 'limited') {
      this.note.show(`Only ${item.stock} ${item.name} in stock.`, 'danger');
    }
  }

  decrease(item: CartItem): void {
    this.cart.change(item.id, -1);
  }
}
