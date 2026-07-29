import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { OrderService } from '../../core/services/order.service';
import { UserService } from '../../core/services/user.service';
import { SettingsService } from '../../core/services/settings.service';
import { OfferService } from '../../core/services/offer.service';
import { StorageService } from '../../core/services/storage.service';
import { NotificationService } from '../../core/services/notification.service';
import { Category, Offer, Order, OrderStatus, Product, UserProfile } from '../../core/models/models';

@Component({
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule, FormsModule, CurrencyPipe, DatePipe, TitleCasePipe],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css',
})
export class AdminComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private productsApi = inject(ProductService);
  private categoriesApi = inject(CategoryService);
  private ordersApi = inject(OrderService);
  private usersApi = inject(UserService);
  private settingsApi = inject(SettingsService);
  private offersApi = inject(OfferService);
  private storageApi = inject(StorageService);
  private note = inject(NotificationService);

  // Plain variables that hold whatever the last API call returned.
  page = 'dashboard';
  products: Product[] = [];
  categories: Category[] = [];
  orders: Order[] = [];
  customers: UserProfile[] = [];
  offers: Offer[] = [];
  editingId: string | null = null;
  editingCategoryId: string | null = null;
  editingOfferId: string | null = null;
  customerSearch = '';
  savingBanner = false;
  uploadingImage = false;

  get filteredCustomers(): UserProfile[] {
    const q = this.customerSearch.trim().toLowerCase();
    if (!q) return this.customers;
    return this.customers.filter(
      (c) => c.name?.toLowerCase().includes(q) || c.mobile?.includes(q) || c.email?.toLowerCase().includes(q),
    );
  }

  get revenue(): number {
    return this.orders.filter((x) => x.status === 'delivered').reduce((n, x) => n + x.grandTotal, 0);
  }

  get pending(): number {
    return this.orders.filter((x) => x.status === 'pending').length;
  }

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  productForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    price: [0, [Validators.required, Validators.min(1)]],
    categoryId: ['', Validators.required],
    stock: [0, [Validators.required, Validators.min(0)]],
    imageUrl: [''],
    active: [true],
  });

  categoryForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    icon: ['bi-grid', Validators.required],
    active: [true],
  });

  offerForm = this.fb.nonNullable.group({
    title: ['', Validators.required],
    subtitle: [''],
    icon: ['bi-percent', Validators.required],
    order: [0, [Validators.required, Validators.min(0)]],
    active: [true],
  });

  bannerForm = this.fb.nonNullable.group({
    eyebrow: [''],
    title: ['', Validators.required],
    subtitle: [''],
    buttonText: ['Shop now'],
    buttonLink: ['/products'],
    icon: ['bi-basket2-fill'],
    active: [true],
  });

  shopInfoForm = this.fb.nonNullable.group({
    shopName: ['AaliyaTraders', Validators.required],
    description: [''],
    email: ['', Validators.email],
    phone: [''],
    address: [''],
    photoUrl: [''],
  });

  savingShopInfo = false;
  uploadingShopPhoto = false;

  ngOnInit(): void {
    console.log('[AdminComponent] Initializing page');
    this.page = (this.route.snapshot.paramMap.get('page') ?? this.route.snapshot.data['page'] ?? 'dashboard') as string;

    // React to /admin/:page changing between sections (products, orders, etc).
    this.route.paramMap.subscribe((params) => {
      const routePage = params.get('page');
      if (routePage) this.loadPage(routePage);
    });

    if (this.page !== 'login') this.loadPage(this.page);
  }

  // Loads only the data each admin section actually needs, instead of
  // fetching every collection on every navigation — keeps the admin area
  // fast and cuts unnecessary Firestore reads.
  private loadPage(page: string): void {
    this.page = page;
    if (page === 'login') return;
    this.loadCategories();
    if (page === 'dashboard' || page === 'orders' || page === 'reports') this.loadOrders();
    if (page === 'dashboard' || page === 'products') this.loadProducts();
    if (page === 'dashboard' || page === 'customers') this.loadCustomers();
    if (page === 'settings') {
      this.loadOffers();
      this.loadBanner();
      this.loadShopInfo();
    }
  }

  // --- API calls: subscribe → store the emitted value in a variable. ---

  private loadProducts(): void {
    this.productsApi.list(false).subscribe({
      next: (products) => (this.products = products),
      error: (error) => console.error('[AdminComponent] Could not load products:', error),
    });
  }

  private loadCategories(): void {
    this.categoriesApi.list(false).subscribe({
      next: (categories) => (this.categories = categories),
      error: (error) => console.error('[AdminComponent] Could not load categories:', error),
    });
  }

  private loadOrders(): void {
    this.ordersApi.list().subscribe({
      next: (orders) => (this.orders = orders),
      error: (error) => console.error('[AdminComponent] Could not load orders:', error),
    });
  }

  private loadCustomers(): void {
    this.usersApi.list().subscribe({
      next: (customers) => (this.customers = customers),
      error: (error) => console.error('[AdminComponent] Could not load customers:', error),
    });
  }

  private loadOffers(): void {
    this.offersApi.list(false).subscribe({
      next: (offers) => (this.offers = offers),
      error: (error) => console.error('[AdminComponent] Could not load offers:', error),
    });
  }

  private loadBanner(): void {
    this.settingsApi.getBanner().subscribe({
      next: (banner) => {
        if (banner) this.bannerForm.patchValue(banner);
      },
      error: (error) => console.error('[AdminComponent] Could not load banner:', error),
    });
  }

  private loadShopInfo(): void {
    this.settingsApi.getShopInfo().subscribe({
      next: (info) => {
        if (info) this.shopInfoForm.patchValue(info);
      },
      error: (error) => console.error('[AdminComponent] Could not load shop info:', error),
    });
  }

  // --- Page actions ---

  login(): void {
    console.log('[AdminComponent] Logging in');
    if (this.loginForm.invalid) {
      console.error('[AdminComponent] Enter a valid email address and password');
      this.loginForm.markAllAsTouched();
      this.note.show('Enter a valid email address and password.', 'danger');
      return;
    }
    const f = this.loginForm.getRawValue();
    this.auth.login(f.email, f.password).subscribe({
      next: () => this.router.navigate(['/admin/dashboard']),
      error: (error) => {
        console.error('[AdminComponent] Admin sign-in failed: check email, password, and Firebase Authentication');
        console.error('[AdminComponent] error.code:', error?.code ?? 'unknown');
        console.error('[AdminComponent] raw error object:', error);
        this.note.show('Invalid email or password.', 'danger');
      },
    });
  }

  saveProduct(): void {
    console.log('[AdminComponent] Saving product');
    if (this.uploadingImage) {
      this.note.show('Please wait for the image to finish uploading before saving.', 'danger');
      return;
    }
    if (this.productForm.invalid) {
      console.warn('[AdminComponent] Product form validation failed');
      this.productForm.markAllAsTouched();
      this.note.show('Name, category, price (above ₹0), and stock are required.', 'danger');
      return;
    }
    const data = this.productForm.getRawValue();
    const save$ = this.editingId ? this.productsApi.update(this.editingId, data) : this.productsApi.create(data);

    save$.subscribe({
      next: (success) => {
        if (success) {
          this.note.show(this.editingId ? 'Product updated successfully.' : 'Product added successfully.', 'success');
          this.cancelEdit();
          this.loadProducts();
        }
        // If it failed, FirestoreHelper has already shown an error toast.
      },
      error: (error) => console.error('[AdminComponent] Could not save product:', error),
    });
  }

  editProduct(product: Product): void {
    console.log('[AdminComponent] Editing product');
    this.editingId = product.id;
    this.productForm.setValue({
      name: product.name,
      description: product.description,
      price: product.price,
      categoryId: product.categoryId,
      stock: product.stock,
      imageUrl: product.imageUrl,
      active: product.active,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    console.log('[AdminComponent] Clearing product form');
    this.editingId = null;
    this.productForm.reset({ name: '', description: '', price: 0, categoryId: '', stock: 0, imageUrl: '', active: true });
  }

  // Lets the admin either type an image URL directly OR pick a file to
  // upload — both write to the same `imageUrl` control, so whichever one
  // they used last is what gets saved with the product.
  onImageFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingImage = true;
    this.storageApi.uploadImage(file, 'products').subscribe({
      next: (url) => {
        this.uploadingImage = false;
        if (url) {
          this.productForm.patchValue({ imageUrl: url });
          this.note.show('Image uploaded.', 'success');
        }
        input.value = ''; // allow re-selecting the same file later
      },
      error: (error) => {
        console.error('[AdminComponent] Image upload failed:', error);
        this.uploadingImage = false;
        input.value = '';
      },
    });
  }

  toggleVisibility(product: Product): void {
    console.log('[AdminComponent] Changing product visibility');
    this.productsApi.update(product.id, { active: !product.active }).subscribe({
      next: (success) => {
        if (success) {
          this.note.show(product.active ? 'Product hidden from customers.' : 'Product visible to customers.', 'success');
          this.loadProducts();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not update product visibility:', error),
    });
  }

  deleteProduct(product: Product): void {
    console.log('[AdminComponent] Deleting product');
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    this.productsApi.delete(product.id).subscribe({
      next: (success) => {
        if (success) {
          this.note.show('Product deleted.', 'success');
          this.loadProducts();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not delete product:', error),
    });
  }

  // --- Categories ---

  saveCategory(): void {
    console.log('[AdminComponent] Saving category');
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      this.note.show('Category name and icon are required.', 'danger');
      return;
    }
    const data = this.categoryForm.getRawValue();
    const save$ = this.editingCategoryId
      ? this.categoriesApi.update(this.editingCategoryId, data)
      : this.categoriesApi.create(data);

    save$.subscribe({
      next: (success) => {
        if (success) {
          this.note.show(this.editingCategoryId ? 'Category updated.' : 'Category added.', 'success');
          this.cancelCategoryEdit();
          this.loadCategories();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not save category:', error),
    });
  }

  editCategory(category: Category): void {
    this.editingCategoryId = category.id;
    this.categoryForm.setValue({ name: category.name, icon: category.icon, active: category.active });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelCategoryEdit(): void {
    this.editingCategoryId = null;
    this.categoryForm.reset({ name: '', icon: 'bi-grid', active: true });
  }

  toggleCategory(category: Category): void {
    this.categoriesApi.update(category.id, { active: !category.active }).subscribe({
      next: (success) => {
        if (success) {
          this.note.show(category.active ? 'Category hidden from customers.' : 'Category visible to customers.', 'success');
          this.loadCategories();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not update category:', error),
    });
  }

  deleteCategory(category: Category): void {
    if (!window.confirm(`Delete category "${category.name}"? This cannot be undone.`)) return;
    this.categoriesApi.delete(category.id).subscribe({
      next: (success) => {
        if (success) {
          this.note.show('Category deleted.', 'success');
          this.loadCategories();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not delete category:', error),
    });
  }

  // --- Home banner & daily offers ---

  saveBanner(): void {
    console.log('[AdminComponent] Saving home banner');
    if (this.bannerForm.invalid) {
      this.bannerForm.markAllAsTouched();
      this.note.show('A banner title is required.', 'danger');
      return;
    }
    this.savingBanner = true;
    this.settingsApi.saveBanner(this.bannerForm.getRawValue()).subscribe({
      next: (success) => {
        this.savingBanner = false;
        if (success) this.note.show('Home banner saved.', 'success');
      },
      error: (error) => {
        this.savingBanner = false;
        console.error('[AdminComponent] Could not save banner:', error);
      },
    });
  }

  saveShopInfo(): void {
    console.log('[AdminComponent] Saving shop info');
    if (this.shopInfoForm.invalid) {
      this.shopInfoForm.markAllAsTouched();
      this.note.show('Shop name is required, and email (if given) must be valid.', 'danger');
      return;
    }
    this.savingShopInfo = true;
    this.settingsApi.saveShopInfo(this.shopInfoForm.getRawValue()).subscribe({
      next: (success) => {
        this.savingShopInfo = false;
        if (success) this.note.show('Shop info saved.', 'success');
      },
      error: (error) => {
        this.savingShopInfo = false;
        console.error('[AdminComponent] Could not save shop info:', error);
      },
    });
  }

  onShopPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingShopPhoto = true;
    this.storageApi.uploadImage(file, 'shop').subscribe({
      next: (url) => {
        this.uploadingShopPhoto = false;
        if (url) {
          this.shopInfoForm.patchValue({ photoUrl: url });
          this.note.show('Shop photo uploaded.', 'success');
        }
        input.value = '';
      },
      error: (error) => {
        console.error('[AdminComponent] Shop photo upload failed:', error);
        this.uploadingShopPhoto = false;
        input.value = '';
      },
    });
  }

  saveOffer(): void {
    console.log('[AdminComponent] Saving offer');
    if (this.offerForm.invalid) {
      this.offerForm.markAllAsTouched();
      this.note.show('An offer title is required.', 'danger');
      return;
    }
    const data = this.offerForm.getRawValue();
    const save$ = this.editingOfferId ? this.offersApi.update(this.editingOfferId, data) : this.offersApi.create(data);

    save$.subscribe({
      next: (success) => {
        if (success) {
          this.note.show(this.editingOfferId ? 'Offer updated.' : 'Offer added.', 'success');
          this.cancelOfferEdit();
          this.loadOffers();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not save offer:', error),
    });
  }

  editOffer(offer: Offer): void {
    this.editingOfferId = offer.id;
    this.offerForm.setValue({
      title: offer.title,
      subtitle: offer.subtitle,
      icon: offer.icon,
      order: offer.order,
      active: offer.active,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelOfferEdit(): void {
    this.editingOfferId = null;
    this.offerForm.reset({ title: '', subtitle: '', icon: 'bi-percent', order: 0, active: true });
  }

  deleteOffer(offer: Offer): void {
    if (!window.confirm(`Delete offer "${offer.title}"? This cannot be undone.`)) return;
    this.offersApi.delete(offer.id).subscribe({
      next: (success) => {
        if (success) {
          this.note.show('Offer deleted.', 'success');
          this.loadOffers();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not delete offer:', error),
    });
  }

  setStatus(id: string, status: OrderStatus): void {
    console.log('[AdminComponent] Changing order status');
    this.ordersApi.updateStatus(id, status).subscribe({
      next: (success) => {
        if (success) {
          this.note.show('Order status updated.', 'success');
          this.loadOrders();
        }
      },
      error: (error) => console.error('[AdminComponent] Could not update order status:', error),
    });
  }

  logout(): void {
    console.log('[AdminComponent] Logging out');
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/admin/login']),
      error: (error) => {
        console.error('[AdminComponent] Sign-out failed:', error);
        this.router.navigate(['/admin/login']);
      },
    });
  }
}
