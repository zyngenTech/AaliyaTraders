import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { CartService } from '../../../../core/services/cart.service';
import { stockLabel, stockState } from '../../../../core/utils/stock.util';
import { ImgSizePipe } from '../../../../shared/img-size.pipe';
import { discountPercent } from '../../../../core/utils/product.util';
import { ProductService } from '../../../../core/services/product.service';
import { CategoryService } from '../../../../core/services/category.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Category, Product } from '../../../../core/models/models';

// Recent searches live in localStorage — purely a client-side convenience,
// no account or server data involved.
const RECENT_SEARCHES_KEY = 'aaliya_recent_searches';
const MAX_RECENT_SEARCHES = 6;

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DecimalPipe, ImgSizePipe],
  templateUrl: './products.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class ProductsComponent implements OnInit {
  // Exposed for the template — same helper used on Home and Product detail
  // so the "Limited stock" / "No stock" wording and threshold stay in sync.
  readonly stockLabel = stockLabel;
  readonly stockState = stockState;
  readonly discountPercent = discountPercent;

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private productsApi = inject(ProductService);
  private categoriesApi = inject(CategoryService);
  private note = inject(NotificationService);
  readonly cart = inject(CartService);

  // Plain variables that hold whatever the last API call returned.
  products: Product[] = [];
  categories: Category[] = [];
  search = '';
  // Set from ?category=<id> on the URL — e.g. arriving from a "Shop by
  // category" tap on the home page. Empty string means "all products".
  categoryId = '';
  loading = true;

  // Drives the search suggestions dropdown under the search box.
  searchFocused = false;
  recentSearches: string[] = [];

  // The category the customer is currently filtering by, if any —
  // used to show its name in the heading and the "clear filter" chip.
  get activeCategory(): Category | undefined {
    return this.categories.find((c) => c.id === this.categoryId);
  }

  get shown(): Product[] {
    const q = this.search.toLowerCase();
    return this.products
      .filter((x) => x.name.toLowerCase().includes(q))
      .filter((x) => !this.categoryId || x.categoryId === this.categoryId);
  }

  // Up to 5 product names that match what's currently typed — shown as
  // tappable suggestions before the customer presses enter.
  get suggestions(): Product[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return [];
    return this.products.filter((x) => x.name.toLowerCase().includes(q)).slice(0, 5);
  }

  // Category names double as "popular searches" — a reasonable proxy for
  // this small shop without needing separate search-analytics data.
  get popularSearches(): string[] {
    return this.categories.slice(0, 6).map((c) => c.name);
  }

  ngOnInit(): void {
    console.log('[ProductsComponent] Loading products page');
    this.loadProducts();
    this.loadCategories();
    this.recentSearches = this.readRecentSearches();

    // React to the search/category query string (e.g. /products?category=abc
    // or /products?q=rice) changing.
    this.route.queryParamMap.subscribe((params) => {
      this.search = params.get('q') ?? '';
      this.categoryId = params.get('category') ?? '';
    });
  }

  private loadProducts(): void {
    this.productsApi.list().subscribe({
      next: (products) => {
        this.products = products;
        this.loading = false;
      },
      error: (error) => {
        console.error('[ProductsComponent] Could not load products:', error);
        this.loading = false;
      },
    });
  }

  private loadCategories(): void {
    this.categoriesApi.list().subscribe({
      next: (categories) => (this.categories = categories),
      error: (error) => console.error('[ProductsComponent] Could not load categories:', error),
    });
  }

  // Removes the category filter but keeps any active search term.
  clearCategory(): void {
    this.router
      .navigate(['/products'], { queryParams: { q: this.search || null } })
      .catch((error) => console.error('[ProductsComponent] Could not clear category filter', error));
  }

  cartQty(productId: string): number {
    return this.cart.items.find((item) => item.id === productId)?.quantity ?? 0;
  }

  increment(product: Product): void {
    const result = this.cart.add(product);
    if (result === 'limited') this.note.show(`Only ${product.stock} ${product.name} in stock.`, 'danger');
  }

  decrement(product: Product): void {
    this.cart.change(product.id, -1);
  }

  add(product: Product): void {
    console.log('[ProductsComponent] Adding to cart');
    if (product.stock < 1) {
      console.warn('[ProductsComponent] Product is out of stock');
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

  searchProducts(value: string): void {
    console.log('[ProductsComponent] Searching catalog');
    this.searchFocused = false;
    this.saveRecentSearch(value);
    this.router
      .navigate(['/products'], { queryParams: { q: value } })
      .catch((error) => console.error('[ProductsComponent] Could not open search results', error));
  }

  clearSearch(): void {
    this.router
      .navigate(['/products'], { queryParams: { q: null } })
      .catch((error) => console.error('[ProductsComponent] Could not clear search', error));
  }

  private readRecentSearches(): string[] {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch (error) {
      console.error('[ProductsComponent] Could not read recent searches:', error);
      return [];
    }
  }

  private saveRecentSearch(value: string): void {
    const term = value.trim();
    if (!term) return;
    try {
      const next = [term, ...this.recentSearches.filter((s) => s.toLowerCase() !== term.toLowerCase())].slice(0, MAX_RECENT_SEARCHES);
      this.recentSearches = next;
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
    } catch (error) {
      console.error('[ProductsComponent] Could not save recent search:', error);
    }
  }
}
