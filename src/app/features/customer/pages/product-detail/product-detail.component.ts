import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { CartService } from '../../../../core/services/cart.service';
import { ProductService } from '../../../../core/services/product.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Product } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [CurrencyPipe],
  templateUrl: './product-detail.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productsApi = inject(ProductService);
  private note = inject(NotificationService);
  readonly cart = inject(CartService);

  // Plain variable that holds whatever the last API call returned.
  product: Product | null = null;

  ngOnInit(): void {
    console.log('[ProductDetailComponent] Loading product page');

    // React to the product id in the URL (e.g. /product/123) changing.
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.loadProduct(id);
      }
    });
  }

  private loadProduct(id: string): void {
    this.productsApi.get(id).subscribe({
      next: (product) => (this.product = product),
      error: (error) => console.error('[ProductDetailComponent] Could not load product:', error),
    });
  }

  add(product: Product): void {
    console.log('[ProductDetailComponent] Adding to cart');
    if (product.stock < 1) {
      console.warn('[ProductDetailComponent] Product is out of stock');
      this.note.show('This product is currently out of stock.', 'danger');
      return;
    }
    this.cart.add(product);
    this.note.show(`${product.name} added to cart`, 'success');
  }

  // Skips the cart entirely — goes straight to checkout with just this one
  // product, without disturbing whatever's already in the customer's cart.
  buyNow(product: Product): void {
    console.log('[ProductDetailComponent] Buy now');
    if (product.stock < 1) {
      this.note.show('This product is currently out of stock.', 'danger');
      return;
    }
    this.router.navigate(['/checkout'], { queryParams: { buyNow: product.id } });
  }
}
