import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { CurrencyPipe } from '@angular/common';
import { take } from 'rxjs/operators';
import { CartService } from '../../../../core/services/cart.service';
import { OrderService } from '../../../../core/services/order.service';
import { ProductService } from '../../../../core/services/product.service';
import { UserService } from '../../../../core/services/user.service';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { CartItem, Order } from '../../../../core/models/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './checkout.component.html',
  styleUrls: ['../../store-shared.css'],
})
export class CheckoutComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private ordersApi = inject(OrderService);
  private productsApi = inject(ProductService);
  private usersApi = inject(UserService);
  private auth = inject(AuthService);
  private note = inject(NotificationService);
  readonly cart = inject(CartService);

  // 'choose' asks a signed-out visitor whether to log in or continue as a
  // guest before showing the delivery form; signed-in customers and anyone
  // who already picked "guest" this visit skip straight to 'form'.
  step: 'choose' | 'form' = 'form';
  placing = false;
  private hasExistingProfile = false;

  // Set only when arriving via a product's "Buy now" button
  // (?buyNow=<productId>) — checking out this single item never touches
  // the customer's saved cart.
  buyNowItem: CartItem | null = null;

  // Whichever the customer is actually checking out — the one buy-now
  // product, or their full cart.
  get orderItems(): CartItem[] {
    return this.buyNowItem ? [this.buyNowItem] : this.cart.items;
  }

  get subtotal(): number {
    return this.orderItems.reduce((sum, x) => sum + x.price * x.quantity, 0);
  }

  get delivery(): number {
    return this.subtotal > 0 ? 30 : 0;
  }

  get total(): number {
    return this.subtotal + this.delivery;
  }

  checkoutForm = this.fb.nonNullable.group({
    customerName: ['', Validators.required],
    mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    village: ['', Validators.required],
    houseNumber: ['', Validators.required],
    street: [''],
    landmark: [''],
    notes: [''],
  });

  ngOnInit(): void {
    const buyNowId = this.route.snapshot.queryParamMap.get('buyNow');
    if (buyNowId) this.loadBuyNowProduct(buyNowId);

    const user = this.auth.currentUser;
    if (!user) {
      // Signed-out visitor reaching checkout for the first time this
      // session — ask login vs guest before showing the address form.
      this.step = 'choose';
      return;
    }
    this.prefillFromProfile(user.uid, user.displayName ?? '');
  }

  private loadBuyNowProduct(productId: string): void {
    this.productsApi.get(productId).subscribe({
      next: (product) => {
        if (!product) {
          this.note.show('That product is no longer available.', 'danger');
          return;
        }
        this.buyNowItem = { ...product, quantity: 1 };
      },
      error: (error) => console.error('[CheckoutComponent] Could not load buy-now product:', error),
    });
  }

  // Loads the customer's saved profile (if any) so they don't have to
  // retype their address every order — this is the same document the
  // Profile page reads and edits.
  private prefillFromProfile(uid: string, displayName: string): void {
    this.usersApi.get(uid).subscribe({
      next: (profile) => {
        this.hasExistingProfile = !!profile;
        this.checkoutForm.patchValue({
          customerName: profile?.name || displayName,
          mobile: profile?.mobile ?? '',
          village: profile?.village ?? '',
          houseNumber: profile?.houseNumber ?? '',
          street: profile?.street ?? '',
          landmark: profile?.landmark ?? '',
        });
      },
      error: (error) => console.error('[CheckoutComponent] Could not load saved profile:', error),
    });
  }

  continueAsGuest(): void {
    console.log('[CheckoutComponent] Continuing checkout as guest');
    this.step = 'form';
  }

  loginInstead(): void {
    this.router.navigate(['/login'], { queryParams: { redirect: '/checkout' } });
  }

  submitOrder(): void {
    console.log('[CheckoutComponent] Submitting cash-on-delivery checkout');
    const problems = this.checkoutProblems();
    if (problems.length) {
      this.checkoutForm.markAllAsTouched();
      const message = `Order not placed: ${problems.join(', ')}.`;
      console.error(`[CheckoutComponent] ${message}`);
      this.note.show(message, 'danger');
      return;
    }

    const f = this.checkoutForm.getRawValue();
    const uid = this.auth.currentUser?.uid;
    const order: Order = {
      orderId: `AT${Date.now().toString().slice(-8)}`,
      userId: uid,
      customerName: f.customerName,
      mobile: f.mobile,
      village: f.village,
      houseNumber: f.houseNumber,
      street: f.street,
      landmark: f.landmark,
      notes: f.notes,
      subtotal: this.subtotal,
      deliveryCharge: this.delivery,
      grandTotal: this.total,
      status: 'pending',
      items: this.orderItems.map((x) => ({
        productId: x.id,
        productName: x.name,
        price: x.price,
        quantity: x.quantity,
        imageUrl: x.imageUrl,
      })),
    };

    this.placing = true;

    // Observable-based API call. take(1) since a Firestore create only
    // ever emits once — this just keeps the subscription tidy.
    this.ordersApi
      .create(order)
      .pipe(take(1))
      .subscribe({
        next: (id) => {
          this.placing = false;
          if (id) {
            // Signed-in customers: save the delivery details as their
            // profile too, so it's prefilled next time and visible/editable
            // on the Profile page — same fields, same document.
            if (uid) {
              this.usersApi
                .save(
                  uid,
                  {
                    name: f.customerName,
                    email: this.auth.currentUser?.email ?? '',
                    mobile: f.mobile,
                    village: f.village,
                    houseNumber: f.houseNumber,
                    street: f.street,
                    landmark: f.landmark,
                  },
                  !this.hasExistingProfile,
                )
                .subscribe({
                  error: (error) => console.error('[CheckoutComponent] Could not save profile:', error),
                });
            }
            // Buy-now never touched the saved cart, so there's nothing to clear.
            if (!this.buyNowItem) this.cart.clear();
            this.note.show(`Order ${order.orderId} placed successfully!`, 'success');
            // Send the customer straight to the order status / view page
            // so they immediately see their order id and current status.
            this.router.navigate(['/order', id]);
          }
          // If it failed (id is null), FirestoreHelper has already shown an error toast.
        },
        error: (error) => {
          // Exact error detail for developers; FirestoreHelper already
          // logged it too, but we log here as well since this is the
          // call site that knows what the user was trying to do.
          console.error('[CheckoutComponent] Order creation failed:', error);
          this.placing = false;
          this.note.show('Could not place your order. Please try again.', 'danger');
        },
      });
  }

  private checkoutProblems(): string[] {
    console.log('[CheckoutComponent] Checking checkout fields');
    const problems: string[] = [];
    const c = this.checkoutForm.controls;
    if (c.customerName.invalid) problems.push('enter customer name');
    if (c.mobile.invalid) problems.push('enter a valid 10-digit mobile number starting with 6–9');
    if (c.village.invalid) problems.push('enter village');
    if (c.houseNumber.invalid) problems.push('enter house number');
    if (!this.orderItems.length) problems.push('add at least one product');
    return problems;
  }
}
