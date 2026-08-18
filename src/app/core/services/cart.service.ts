import { Injectable } from '@angular/core';
import { CartItem, Product } from '../models/models';

export type CartAddResult = 'added' | 'limited' | 'out-of-stock';
export type CartChangeResult = 'ok' | 'limited';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageKey = 'aaliya-cart';

  // Plain array — read it directly in templates, no signals/observables.
  items: CartItem[] = this.loadFromStorage();

  get count(): number {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  get subtotal(): number {
    return this.items.reduce((total, item) => total + item.price * item.quantity, 0);
  }

  // Returns 'limited' (and adds nothing) when the cart already holds as many
  // as are in stock, so the caller can tell the customer why nothing changed
  // instead of the button silently doing nothing.
  add(product: Product): CartAddResult {
    console.log('[CartService] Adding product');
    if (product.stock < 1) {
      console.warn('[CartService] Product is out of stock and was not added');
      return 'out-of-stock';
    }
    const existing = this.items.find((item) => item.id === product.id);
    if (existing) {
      // Always refresh to the stock figure we were just given — the cart
      // may have cached an older, higher number from an earlier visit.
      existing.stock = product.stock;
      if (existing.quantity >= existing.stock) {
        this.saveToStorage();
        return 'limited';
      }
      existing.quantity += 1;
    } else {
      this.items.push({ ...product, quantity: 1 });
    }
    this.saveToStorage();
    return 'added';
  }

  // delta > 0 that would push quantity past the item's known stock is
  // capped at that stock instead, and reported back as 'limited'.
  change(id: string, delta: number): CartChangeResult {
    console.log('[CartService] Changing quantity');
    const item = this.items.find((item) => item.id === id);
    let result: CartChangeResult = 'ok';
    if (item) {
      const requested = item.quantity + delta;
      if (delta > 0 && requested > item.stock) result = 'limited';
      item.quantity = Math.max(0, Math.min(item.stock, requested));
    }
    this.items = this.items.filter((item) => item.quantity > 0);
    this.saveToStorage();
    return result;
  }

  // Refreshes a cart item's stock to the live figure from Firestore and
  // clamps its quantity down if the shop now has fewer than the customer
  // already had queued up. Returns true when the quantity had to be reduced,
  // so the caller can let the customer know.
  syncStock(id: string, liveStock: number): boolean {
    const item = this.items.find((item) => item.id === id);
    if (!item) return false;
    item.stock = liveStock;
    const reduced = item.quantity > liveStock;
    if (reduced) item.quantity = Math.max(0, liveStock);
    this.items = this.items.filter((item) => item.quantity > 0);
    this.saveToStorage();
    return reduced;
  }

  remove(id: string): void {
    console.log('[CartService] Removing item');
    this.items = this.items.filter((item) => item.id !== id);
    this.saveToStorage();
  }

  clear(): void {
    console.log('[CartService] Clearing cart');
    this.items = [];
    this.saveToStorage();
  }

  private loadFromStorage(): CartItem[] {
    console.log('[CartService] Loading saved cart');
    try {
      return JSON.parse(localStorage.getItem(this.storageKey) ?? '[]');
    } catch (error) {
      console.error('[CartService] Saved cart could not be read; starting with an empty cart', error);
      return [];
    }
  }

  private saveToStorage(): void {
    console.log('[CartService] Saving cart');
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.items));
    } catch (error) {
      console.error('[CartService] Cart could not be saved in this browser', error);
    }
  }
}
