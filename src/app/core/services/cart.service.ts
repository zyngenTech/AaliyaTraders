import { Injectable } from '@angular/core';
import { CartItem, Product } from '../models/models';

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

  add(product: Product): void {
    console.log('[CartService] Adding product');
    if (product.stock < 1) {
      console.warn('[CartService] Product is out of stock and was not added');
      return;
    }
    const existing = this.items.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + 1, existing.stock);
    } else {
      this.items.push({ ...product, quantity: 1 });
    }
    this.saveToStorage();
  }

  change(id: string, delta: number): void {
    console.log('[CartService] Changing quantity');
    const item = this.items.find((item) => item.id === id);
    if (item) {
      item.quantity = Math.max(0, Math.min(item.stock, item.quantity + delta));
    }
    this.items = this.items.filter((item) => item.quantity > 0);
    this.saveToStorage();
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
