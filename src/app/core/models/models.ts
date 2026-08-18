import { Timestamp } from '@angular/fire/firestore';
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
export interface Category { id: string; name: string; icon: string; active: boolean; }
export interface ProductSpec { key: string; value: string; }

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  // Optional "was" price — shown struck-through with a computed discount %
  // whenever it's set and higher than the current price. Left unset, the
  // product card/detail just show the plain price like before.
  oldPrice?: number;
  categoryId: string;
  stock: number;
  imageUrl: string;
  active: boolean;
  // Optional spec sheet shown as a table on the product detail page.
  specifications?: ProductSpec[];
  // Cached rating summary, kept in sync by ReviewService whenever a review
  // is added — avoids re-reading every review just to show a star rating
  // in a product grid.
  ratingAvg?: number;
  ratingCount?: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// A customer's review of a product. Any signed-in customer can leave one —
// there's no "verified purchase" gating, keeping this lightweight.
export interface Review {
  id?: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number; // 1–5
  comment: string;
  createdAt?: Timestamp;
}

export interface CartItem extends Product { quantity: number; }
export interface OrderItem { productId: string; productName: string; price: number; quantity: number; imageUrl: string; }

// One entry in an order's status history — recorded every time an admin
// changes the status, so the customer-facing timeline can show a real
// time/date (and an optional note from the store) per step, not just the
// current status.
export interface OrderStatusEvent {
  status: OrderStatus;
  at: Timestamp;
  note?: string;
}

export interface Order { id?: string; orderId: string; userId?: string; customerName: string; mobile: string; houseNumber: string; street: string; landmark: string; village: string; notes?: string; subtotal: number; deliveryCharge: number; grandTotal: number; status: OrderStatus; statusHistory?: OrderStatusEvent[]; createdAt?: Timestamp; updatedAt?: Timestamp; items: OrderItem[]; }
export interface AdminUser { uid: string; name: string; email: string; role: 'admin'; }

// Single admin-managed document (fixed id: "shopInfo") with the shop's
// public contact details — shown on the About and Contact pages.
export interface ShopInfo {
  id?: string;
  shopName: string;
  description: string;
  email: string;
  phone: string;
  whatsapp?: string;
  instagram?: string;
  address: string;
  photoUrl: string;
  updatedAt?: Timestamp;
}

// A customer's saved profile. Keyed by their Firebase Auth uid so that
// saving it again always updates the SAME document (upsert), never a duplicate.
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  mobile: string;
  village?: string;
  houseNumber?: string;
  street?: string;
  landmark?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Single admin-managed document (fixed id: "homeBanner") that drives the
// hero/promo banner shown at the top of the storefront home page.
export interface HomeBanner {
  id?: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  icon: string;
  active: boolean;
  updatedAt?: Timestamp;
}

// Admin-managed "daily offers" shown on the home page below the banner.
export interface Offer {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  active: boolean;
  order: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// The five customer-facing stages of an order's journey, used to drive the
// Flipkart-style progress tracker on the order details page. "cancelled" is
// handled separately in the UI rather than as a step on this line.
export const ORDER_STEPS: { status: OrderStatus; label: string; icon: string }[] = [
  { status: 'pending', label: 'Order placed', icon: 'bi-bag-check' },
  { status: 'confirmed', label: 'Confirmed', icon: 'bi-clipboard-check' },
  { status: 'preparing', label: 'Preparing', icon: 'bi-box-seam' },
  { status: 'ready', label: 'Out for delivery', icon: 'bi-truck' },
  { status: 'delivered', label: 'Delivered', icon: 'bi-house-check' },
];
