import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { CartService } from '../../../../core/services/cart.service';
import { ProductService } from '../../../../core/services/product.service';
import { CategoryService } from '../../../../core/services/category.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { Category, Product } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './products.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class ProductsComponent implements OnInit {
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

  ngOnInit(): void {
    console.log('[ProductsComponent] Loading products page');
    this.loadProducts();
    this.loadCategories();

    // React to the search/category query string (e.g. /products?category=abc
    // or /products?q=rice) changing.
    this.route.queryParamMap.subscribe((params) => {
      this.search = params.get('q') ?? '';
      this.categoryId = params.get('category') ?? '';
    });
  }

  private loadProducts(): void {
    this.productsApi.list().subscribe({
      next: (products) => (this.products = products),
      error: (error) => console.error('[ProductsComponent] Could not load products:', error),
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

  add(product: Product): void {
    console.log('[ProductsComponent] Adding to cart');
    if (product.stock < 1) {
      console.warn('[ProductsComponent] Product is out of stock');
      this.note.show('This product is currently out of stock.', 'danger');
      return;
    }
    this.cart.add(product);
    this.note.show(`${product.name} added to cart`, 'success');
  }

  searchProducts(value: string): void {
    console.log('[ProductsComponent] Searching catalog');
    this.router
      .navigate(['/products'], { queryParams: { q: value } })
      .catch((error) => console.error('[ProductsComponent] Could not open search results', error));
  }
}
