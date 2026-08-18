import { Product } from '../models/models';

// Whole-number discount % off the old price, or 0 if the product has no
// genuine discount set (oldPrice missing, or not actually higher than the
// current price).
export function discountPercent(product: Pick<Product, 'price' | 'oldPrice'>): number {
  if (!product.oldPrice || product.oldPrice <= product.price) return 0;
  return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
}
