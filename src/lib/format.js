export const money = (n) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);

export { calcTotals, SHIPPING_THRESHOLD, TAX_RATE } from '../../shared/pricing.js';
