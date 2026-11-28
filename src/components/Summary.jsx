import { money } from '../lib/format.js';

export default function Summary({ totals }) {
  return (
    <dl className="totals">
      <dt>Subtotal</dt>
      <dd>{money(totals.subtotal)}</dd>
      <dt>Shipping</dt>
      <dd>{totals.shipping === 0 ? 'Free' : money(totals.shipping)}</dd>
      <dt>Tax (8%)</dt>
      <dd>{money(totals.tax)}</dd>
      <dt className="grand">Total</dt>
      <dd className="grand">{money(totals.total)}</dd>
    </dl>
  );
}
