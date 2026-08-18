import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CartService } from '../../../../core/services/cart.service';
import { ProductService } from '../../../../core/services/product.service';
import { CategoryService } from '../../../../core/services/category.service';
import { ReviewService } from '../../../../core/services/review.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ImgSizePipe } from '../../../../shared/img-size.pipe';
import { Category, Product, Review } from '../../../../core/models/models';
import { stockLabel, stockState } from '../../../../core/utils/stock.util';
import { discountPercent } from '../../../../core/utils/product.util';

@Component({
  standalone: true,
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink, ReactiveFormsModule, ImgSizePipe],
  templateUrl: './product-detail.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class ProductDetailComponent implements OnInit {
  readonly stockLabel = stockLabel;
  readonly stockState = stockState;
  readonly discountPercent = discountPercent;
  readonly stars = [1, 2, 3, 4, 5];

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private productsApi = inject(ProductService);
  private categoriesApi = inject(CategoryService);
  private reviewsApi = inject(ReviewService);
  private auth = inject(AuthService);
  private note = inject(NotificationService);
  readonly cart = inject(CartService);

  // Plain variables that hold whatever the last API call returned.
  product: Product | null = null;
  related: Product[] = [];
  categories: Category[] = [];
  reviews: Review[] = [];
  reviewsLoading = true;
  isSignedIn = false;
  submittingReview = false;

  reviewForm = this.fb.nonNullable.group({
    rating: [5, [Validators.required, Validators.min(1), Validators.max(5)]],
    comment: ['', Validators.required],
  });

  // Drives a skeleton instead of a misleading "not found" flash while the
  // product is still loading.
  loading = true;
  // Simple full-screen image viewer — tap the photo to open it larger.
  imageOpen = false;

  ngOnInit(): void {
    console.log('[ProductDetailComponent] Loading product page');
    this.loadCategories();
    this.auth.authState$.subscribe((user) => (this.isSignedIn = !!user));

    // React to the product id in the URL (e.g. /product/123) changing.
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.loading = true;
        this.imageOpen = false;
        this.loadProduct(id);
        this.loadReviews(id);
      }
    });
  }

  private loadReviews(productId: string): void {
    this.reviewsLoading = true;
    this.reviewsApi.listByProduct(productId).subscribe({
      next: (reviews) => {
        this.reviews = reviews;
        this.reviewsLoading = false;
      },
      error: (error) => {
        console.error('[ProductDetailComponent] Could not load reviews:', error);
        this.reviewsLoading = false;
      },
    });
  }

  submitReview(product: Product): void {
    console.log('[ProductDetailComponent] Submitting review');
    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      this.note.show('Please choose a rating and write a short comment.', 'danger');
      return;
    }
    const user = this.auth.currentUser;
    if (!user) {
      this.note.show('Please sign in to leave a review.', 'danger');
      return;
    }
    const f = this.reviewForm.getRawValue();
    this.submittingReview = true;
    this.reviewsApi
      .add({
        productId: product.id,
        userId: user.uid,
        userName: user.displayName || 'A customer',
        rating: f.rating,
        comment: f.comment,
      })
      .subscribe({
        next: (success) => {
          this.submittingReview = false;
          if (success) {
            this.note.show('Thanks for your review!', 'success');
            this.reviewForm.reset({ rating: 5, comment: '' });
            this.loadReviews(product.id);
            this.loadProduct(product.id); // refresh the cached rating shown on this page
          }
        },
        error: (error) => {
          this.submittingReview = false;
          console.error('[ProductDetailComponent] Could not submit review:', error);
        },
      });
  }

  private loadCategories(): void {
    this.categoriesApi.list().subscribe({
      next: (categories) => (this.categories = categories),
      error: (error) => console.error('[ProductDetailComponent] Could not load categories:', error),
    });
  }

  private loadProduct(id: string): void {
    this.productsApi.get(id).subscribe({
      next: (product) => {
        this.product = product;
        this.loading = false;
        if (product) this.loadRelated(product);
      },
      error: (error) => {
        console.error('[ProductDetailComponent] Could not load product:', error);
        this.loading = false;
      },
    });
  }

  // "Related products" = other active items in the same category, minus
  // this one — no new query needed, just filters the normal product list.
  private loadRelated(product: Product): void {
    this.productsApi.list().subscribe({
      next: (products) => {
        this.related = products.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 8);
      },
      error: (error) => console.error('[ProductDetailComponent] Could not load related products:', error),
    });
  }

  categoryName(categoryId: string): string {
    return this.categories.find((c) => c.id === categoryId)?.name ?? '';
  }

  // How many of this product are already in the cart — the detail page
  // shows a stepper instead of an Add button once at least one is in.
  cartQty(productId: string): number {
    return this.cart.items.find((item) => item.id === productId)?.quantity ?? 0;
  }

  increment(product: Product): void {
    console.log('[ProductDetailComponent] Increasing cart quantity');
    const result = this.cart.add(product);
    if (result === 'limited') {
      this.note.show(`Only ${product.stock} ${product.name} in stock.`, 'danger');
    }
  }

  decrement(product: Product): void {
    console.log('[ProductDetailComponent] Decreasing cart quantity');
    this.cart.change(product.id, -1);
  }

  add(product: Product): void {
    console.log('[ProductDetailComponent] Adding to cart');
    if (product.stock < 1) {
      console.warn('[ProductDetailComponent] Product is out of stock');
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
