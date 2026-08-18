import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { CartService } from '../../../../core/services/cart.service';
import { ProductService } from '../../../../core/services/product.service';
import { CategoryService } from '../../../../core/services/category.service';
import { SettingsService } from '../../../../core/services/settings.service';
import { OfferService } from '../../../../core/services/offer.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Category, HomeBanner, Offer, Product } from '../../../../core/models/models';
import { stockLabel, stockState } from '../../../../core/utils/stock.util';
import { ImgSizePipe } from '../../../../shared/img-size.pipe';
import { discountPercent } from '../../../../core/utils/product.util';

const DEFAULT_BANNER: HomeBanner = {
  eyebrow: 'EVERYDAY VALUE',
  title: 'Quality you trust, prices you\u2019ll love.',
  subtitle: '',
  buttonText: 'Shop now',
  buttonLink: '/products',
  icon: 'bi-basket2-fill',
  active: true,
};

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ImgSizePipe],
  templateUrl: './home.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class HomeComponent implements OnInit {
  readonly stockLabel = stockLabel;
  readonly stockState = stockState;
  readonly discountPercent = discountPercent;

  private router = inject(Router);
  private productsApi = inject(ProductService);
  private categoriesApi = inject(CategoryService);
  private settingsApi = inject(SettingsService);
  private offersApi = inject(OfferService);
  private note = inject(NotificationService);
  readonly cart = inject(CartService);

  // Plain variables that hold whatever the last API call returned.
  products: Product[] = [];
  categories: Category[] = [];
  offers: Offer[] = [];
  // Falls back to a sensible default until (or unless) the admin saves one,
  // so the home page never looks broken on a fresh install.
  banner: HomeBanner = DEFAULT_BANNER;

  // Drives skeleton placeholders instead of a misleading "no products yet"
  // message flashing for the second or two it takes Firestore to answer.
  productsLoading = true;
  categoriesLoading = true;

  // Quick-search box at the top of the home page. Reuses the existing
  // ?q= search already supported by the products page — no new search logic.
  homeSearch = '';

  ngOnInit(): void {
    console.log('[HomeComponent] Loading home page');
    this.loadProducts();
    this.loadCategories();
    this.loadBanner();
    this.loadOffers();
  }

  // "New arrivals" reuses the same product list (already ordered newest
  // first by the service) — just the first handful of it, no extra call.
  get newArrivals(): Product[] {
    return this.products.slice(0, 8);
  }

  private loadProducts(): void {
    this.productsApi.list().subscribe({
      next: (products) => {
        this.products = products;
        this.productsLoading = false;
      },
      error: (error) => {
        console.error('[HomeComponent] Could not load products:', error);
        this.productsLoading = false;
      },
    });
  }

  private loadCategories(): void {
    this.categoriesApi.list().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.categoriesLoading = false;
      },
      error: (error) => {
        console.error('[HomeComponent] Could not load categories:', error);
        this.categoriesLoading = false;
      },
    });
  }

  private loadBanner(): void {
    this.settingsApi.getBanner().subscribe({
      next: (banner) => {
        if (banner && banner.active) this.banner = banner;
      },
      error: (error) => console.error('[HomeComponent] Could not load banner:', error),
    });
  }

  private loadOffers(): void {
    this.offersApi.list().subscribe({
      next: (offers) => (this.offers = offers),
      error: (error) => console.error('[HomeComponent] Could not load offers:', error),
    });
  }

  // Sends the customer to the full catalog with their search term applied —
  // the products page already knows how to filter by ?q=.
  goSearch(term: string): void {
    console.log('[HomeComponent] Searching from home page');
    this.router
      .navigate(['/products'], { queryParams: { q: term || null } })
      .catch((error) => console.error('[HomeComponent] Could not open search results', error));
  }

  // How many of this product are already in the cart — drives whether the
  // card shows an "Add" button or a quantity stepper.
  cartQty(productId: string): number {
    return this.cart.items.find((item) => item.id === productId)?.quantity ?? 0;
  }

  increment(product: Product): void {
    console.log('[HomeComponent] Increasing cart quantity');
    const result = this.cart.add(product);
    if (result === 'limited') {
      this.note.show(`Only ${product.stock} ${product.name} in stock.`, 'danger');
    }
  }

  decrement(product: Product): void {
    console.log('[HomeComponent] Decreasing cart quantity');
    this.cart.change(product.id, -1);
  }

  add(product: Product): void {
    console.log('[HomeComponent] Adding to cart');
    if (product.stock < 1) {
      console.warn('[HomeComponent] Product is out of stock');
      this.note.show('This product is currently out of stock.', 'danger');
      return;
    }
    const result = this.cart.add(product);
    if (result === 'limited') {
      this.note.show(`Only ${product.stock} ${product.name} in stock — you already have the max in your cart.`, 'danger');
      return;
    }
    this.note.show(`${product.name} added to cart`, 'success');
  }
}
