import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { createOrder } from '../api/orders.js';
import { calcTotals, money } from '../lib/format.js';
import { load, save } from '../lib/storage.js';
import Summary from '../components/Summary.jsx';
import { useSession } from '../lib/authClient.js';

const EMPTY = { name: '', email: '', address: '', city: '', zip: '', card: '', expiry: '', cvc: '' };

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = 'Required';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
  if (!f.address.trim()) e.address = 'Required';
  if (!f.city.trim()) e.city = 'Required';
  if (!/^\d{4,10}$/.test(f.zip.replace(/\s/g, ''))) e.zip = 'Enter a valid postal code';
  if (!/^\d{16}$/.test(f.card.replace(/\s/g, ''))) e.card = 'Enter 16 digits';
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(f.expiry)) e.expiry = 'Use MM/YY';
  if (!/^\d{3,4}$/.test(f.cvc)) e.cvc = '3–4 digits';
  return e;
}

export default function Checkout() {
  const { cart, subtotal, clearCart, notify } = useStore();
  const navigate = useNavigate();
  const { data: session } = useSession();
  // Pre-fill from the account and the last order's address (never the card).
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    name: session?.user.name ?? '',
    email: session?.user.email ?? '',
    ...load('shipping', {}),
  }));
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const totals = calcTotals(subtotal);

  if (cart.length === 0)
    return (
      <div className="empty">
        <h2>Nothing to check out</h2>
        <Link to="/" className="btn">Browse products</Link>
      </div>
    );

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setPlacing(true);
    setSubmitError(null);
    const { name, email, address, city, zip } = form;
    const shipping = { name, email, address, city, zip };
    save('shipping', shipping);
    try {
      const order = await createOrder({ items: cart, shipping });
      clearCart();
      notify('Order placed successfully!');
      navigate('/orders', { state: { newOrderId: order.id } });
    } catch (err) {
      if (err.status === 401) {
        // Session expired or was revoked from another device.
        navigate('/login?redirect=/checkout');
        return;
      }
      setSubmitError(err.message);
      setPlacing(false);
    }
  };

  const field = (key, label, props = {}) => (
    <label className={`field ${errors[key] ? 'has-error' : ''}`}>
      <span>{label}</span>
      <input value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <small className="error">{errors[key]}</small>}
    </label>
  );

  return (
    <>
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form className="checkout-form" onSubmit={submit} noValidate>
          <fieldset>
            <legend>Shipping</legend>
            {field('name', 'Full name', { autoComplete: 'name' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
            {field('address', 'Address', { autoComplete: 'street-address' })}
            <div className="row">
              {field('city', 'City', { autoComplete: 'address-level2' })}
              {field('zip', 'Postal code', { autoComplete: 'postal-code' })}
            </div>
          </fieldset>
          <fieldset>
            <legend>Payment <span className="muted small">(demo — no real charge)</span></legend>
            {field('card', 'Card number', { inputMode: 'numeric', placeholder: '4242 4242 4242 4242' })}
            <div className="row">
              {field('expiry', 'Expiry', { placeholder: 'MM/YY' })}
              {field('cvc', 'CVC', { inputMode: 'numeric', placeholder: '123' })}
            </div>
          </fieldset>
          {submitError && (
            <div className="alert" role="alert">
              {submitError} <Link to="/cart">Review cart</Link>
            </div>
          )}
          <button className="btn block" disabled={placing}>
            {placing ? 'Placing order…' : `Place order · ${money(totals.total)}`}
          </button>
        </form>

        <aside className="summary">
          <h2>Your items</h2>
          <ul className="mini-list">
            {cart.map((i) => (
              <li key={i.id}>
                <span>{i.emoji} {i.name} × {i.qty}</span>
                <span>{money(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <Summary totals={totals} />
        </aside>
      </div>
    </>
  );
}
