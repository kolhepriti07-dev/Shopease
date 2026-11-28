import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProducts } from '../api/products.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import LoadError from '../components/LoadError.jsx';

export default function Wishlist() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState(null);

  const [error, setError] = useState(null);

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <LoadError message={error} />;
  if (!products) return <p className="muted center">Loading…</p>;
  const saved = products.filter((p) => wishlist.includes(p.id));

  if (saved.length === 0)
    return (
      <div className="empty">
        <h2>Your wishlist is empty</h2>
        <p className="muted">Tap ♡ on any product to save it for later.</p>
        <Link to="/" className="btn">Browse products</Link>
      </div>
    );

  return (
    <>
      <h1>Wishlist</h1>
      <div className="grid">
        {saved.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
