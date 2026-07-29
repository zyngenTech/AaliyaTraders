import { Timestamp } from '@angular/fire/firestore';
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
export interface Category { id: string; name: string; icon: string; active: boolean; }
export interface Product { id: string; name: string; description: string; price: number; categoryId: string; stock: number; imageUrl: string; active: boolean; createdAt?: Timestamp; updatedAt?: Timestamp; }
export interface CartItem extends Product { quantity: number; }
export interface OrderItem { productId: string; productName: string; price: number; quantity: number; imageUrl: string; }
export interface Order { id?: string; orderId: string; userId?: string; customerName: string; mobile: string; houseNumber: string; street: string; landmark: string; village: string; notes?: string; subtotal: number; deliveryCharge: number; grandTotal: number; status: OrderStatus; createdAt?: Timestamp; updatedAt?: Timestamp; items: OrderItem[]; }
export interface AdminUser { uid: string; name: string; email: string; role: 'admin'; }

// Single admin-managed document (fixed id: "shopInfo") with the shop's
// public contact details — shown on the About and Contact pages.
export interface ShopInfo {
  id?: string;
  shopName: string;
  description: string;
  email: string;
  phone: string;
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
