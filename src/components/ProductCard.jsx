import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { money } from '../lib/format.js';
import ProductImage from './ProductImage.jsx';
import Rating from './Rating.jsx';

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const saved = isWishlisted(product.id);
  const outOfStock = product.stock === 0;

  return (
    <article className="card">
      <button
        className={`wish-btn ${saved ? 'active' : ''}`}
        onClick={() => toggleWishlist(product)}
        aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
      >{saved ? '♥' : '♡'}</button>
      <Link to={`/product/${product.id}`} className="card-link">
        <ProductImage product={product} />
        <div className="card-body">
          <span className="category">{product.category}</span>
          <h3>{product.name}</h3>
          <Rating value={product.rating} />
        </div>
      </Link>
      <div className="card-footer">
        <strong>{money(product.price)}</strong>
        <button className="btn" disabled={outOfStock} onClick={() => addToCart(product)}>
          {outOfStock ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
