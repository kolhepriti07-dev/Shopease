import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { money, calcTotals, SHIPPING_THRESHOLD } from '../lib/format.js';
import ProductImage from '../components/ProductImage.jsx';
import QtyPicker from '../components/QtyPicker.jsx';
import Summary from '../components/Summary.jsx';

export default function Cart() {
  const { cart, subtotal, updateQty, removeFromCart, clearCart } = useStore();
  const totals = calcTotals(subtotal);

  if (cart.length === 0)
    return (
      <div className="empty">
        <h2>Your cart is empty</h2>
        <Link to="/" className="btn">Start shopping</Link>
      </div>
    );

  return (
    <>
      <h1>Shopping cart</h1>
      <div className="cart-layout">
        <div>
          <ul className="cart-list">
            {cart.map((item) => (
              <li key={item.id} className="cart-item">
                <ProductImage product={item} size="sm" />
                <div className="cart-item-info">
                  <Link to={`/product/${item.id}`}>
                    <strong>{item.name}</strong>
                  </Link>
                  <span className="muted small">{money(item.price)} each</span>
                  <button className="link danger" onClick={() => removeFromCart(item.id)}>
                    Remove
                  </button>
                </div>
                <QtyPicker
                  value={item.qty}
                  max={item.stock}
                  onChange={(q) => updateQty(item.id, q)}
                />
                <strong className="line-total">{money(item.price * item.qty)}</strong>
              </li>
            ))}
          </ul>
          <button className="link danger" onClick={clearCart}>Clear cart</button>
        </div>

        <aside className="summary">
          <h2>Order summary</h2>
          <Summary totals={totals} />
          {totals.shipping > 0 && (
            <p className="muted small">
              Add {money(SHIPPING_THRESHOLD - subtotal)} more for free shipping.
            </p>
          )}
          <Link to="/checkout" className="btn block">Proceed to checkout</Link>
          <Link to="/" className="btn ghost block">Continue shopping</Link>
        </aside>
      </div>
    </>
  );
}
