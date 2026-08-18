// Shared low-stock threshold: anything below this (but still > 0) is
// flagged as "Limited stock" instead of a plain "In stock".
const LOW_STOCK_THRESHOLD = 5;

export type StockState = 'out' | 'limited' | 'in';

export function stockState(stock: number): StockState {
  if (stock <= 0) return 'out';
  if (stock < LOW_STOCK_THRESHOLD) return 'limited';
  return 'in';
}

export function stockLabel(stock: number): string {
  switch (stockState(stock)) {
    case 'out':
      return 'No stock';
    case 'limited':
      return 'Limited stock';
    default:
      return 'In stock';
  }
}
