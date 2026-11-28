import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getProduct } from '../api/products.js';
import { useStore } from '../context/StoreContext.jsx';
import { money } from '../lib/format.js';
import ProductImage from '../components/ProductImage.jsx';
import Rating from '../components/Rating.jsx';
import QtyPicker from '../components/QtyPicker.jsx';
import LoadError from '../components/LoadError.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [product, setProduct] = useState(undefined);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setProduct(undefined);
    setError(null);
    setQty(1);
    getProduct(id)
      .then((p) => active && setProduct(p))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [id]);

  if (error) return <LoadError message={error} />;
  if (product === undefined) return <p className="muted center">Loading…</p>;
  if (product === null)
    return (
      <div className="empty">
        <p>Product not found.</p>
        <Link to="/" className="btn">Back to shop</Link>
      </div>
    );

  const outOfStock = product.stock === 0;
  const lowStock = !outOfStock && product.stock < 10;
  const saved = isWishlisted(product.id);

  return (
    <>
      <Link to="/" className="back">← Back to shop</Link>
      <div className="detail">
        <ProductImage product={product} size="lg" />
        <div className="detail-info">
          <span className="category">{product.category}</span>
          <h1>{product.name}</h1>
          <Rating value={product.rating} />
          <p className="price-lg">{money(product.price)}</p>
          <p>{product.description}</p>
          <p className={`stock ${outOfStock ? 'out' : lowStock ? 'low' : ''}`}>
            {outOfStock ? 'Out of stock' : lowStock ? `Only ${product.stock} left` : 'In stock'}
          </p>

          {!outOfStock && (
            <div className="qty-row">
              <QtyPicker value={qty} max={product.stock} onChange={setQty} />
              <button className="btn" onClick={() => addToCart(product, qty)}>
                Add to cart
              </button>
              <button
                className="btn outline"
                onClick={() => {
                  addToCart(product, qty);
                  navigate('/cart');
                }}
              >
                Buy now
              </button>
            </div>
          )}
          <button className="btn ghost" onClick={() => toggleWishlist(product)}>
            {saved ? '♥ Saved to wishlist' : '♡ Save to wishlist'}
          </button>
        </div>
      </div>
    </>
  );
}
