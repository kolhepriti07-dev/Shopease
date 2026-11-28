import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getOrders } from '../api/orders.js';
import { money } from '../lib/format.js';
import LoadError from '../components/LoadError.jsx';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const { state } = useLocation();
  const newOrderId = state?.newOrderId;

  const [error, setError] = useState(null);

  useEffect(() => {
    getOrders()
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <LoadError message={error} />;
  if (!orders) return <p className="muted center">Loading…</p>;

  if (orders.length === 0)
    return (
      <div className="empty">
        <h2>No orders yet</h2>
        <Link to="/" className="btn">Start shopping</Link>
      </div>
    );

  return (
    <>
      {newOrderId && (
        <div className="success">
          🎉 Thanks! Your order <strong>{newOrderId}</strong> has been placed.
        </div>
      )}
      <h1>Your orders</h1>
      <div className="orders">
        {orders.map((o) => (
          <article key={o.id} className={`order ${o.id === newOrderId ? 'highlight' : ''}`}>
            <header>
              <div>
                <strong>{o.id}</strong>
                <span className="muted small"> · {new Date(o.createdAt).toLocaleString()}</span>
              </div>
              <span className="status">{o.status}</span>
            </header>
            <ul className="mini-list">
              {o.items.map((i) => (
                <li key={i.id}>
                  <span>{i.emoji} {i.name} × {i.qty}</span>
                  <span>{money(i.price * i.qty)}</span>
                </li>
              ))}
            </ul>
            <footer>
              <span className="muted small">
                Ship to {o.shipping.name}, {o.shipping.city}
              </span>
              <strong>Total {money(o.totals.total)}</strong>
            </footer>
          </article>
        ))}
      </div>
    </>
  );
}
