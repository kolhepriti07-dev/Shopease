import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts, getCategories } from '../api/products.js';
import ProductCard from '../components/ProductCard.jsx';
import LoadError from '../components/LoadError.jsx';

const SORTS = {
  featured: () => 0,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
  name: (a, b) => a.name.localeCompare(b.name),
};

export default function Home() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const category = params.get('category') ?? 'All';
  const sort = params.get('sort') ?? 'featured';
  const inStockOnly = params.get('stock') === '1';

  const setParam = (key, value, empty) => {
    const next = new URLSearchParams(params);
    if (value === empty || value === '') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    Promise.all([getProducts(), getCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch((err) => setError(err.message));
  }, []);

  const visible = useMemo(() => {
    if (!products) return [];
    const term = q.trim().toLowerCase();
    return products
      .filter((p) => category === 'All' || p.category === category)
      .filter((p) => !inStockOnly || p.stock > 0)
      .filter(
        (p) =>
          !term ||
          p.name.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term)
      )
      .sort(SORTS[sort] ?? SORTS.featured);
  }, [products, q, category, sort, inStockOnly]);

  return (
    <>
      <section className="hero">
        <h1>Everything you need, delivered.</h1>
        <p>Free shipping on orders over $50 · 30-day easy returns</p>
      </section>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search products…"
          value={q}
          onChange={(e) => setParam('q', e.target.value, '')}
          aria-label="Search products"
        />
        <select
          value={sort}
          onChange={(e) => setParam('sort', e.target.value, 'featured')}
          aria-label="Sort"
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="rating">Top rated</option>
          <option value="name">Name A–Z</option>
        </select>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setParam('stock', e.target.checked ? '1' : '', '')}
          />
          In stock only
        </label>
      </div>

      <div className="chips">
        {['All', ...categories].map((c) => (
          <button
            key={c}
            className={`chip ${c === category ? 'active' : ''}`}
            onClick={() => setParam('category', c, 'All')}
          >
            {c}
          </button>
        ))}
      </div>

      {error ? (
        <LoadError message={error} />
      ) : !products ? (
        <p className="muted center">Loading products…</p>
      ) : visible.length === 0 ? (
        <div className="empty">
          <p>No products match your filters.</p>
          <button className="btn outline" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <p className="muted small">
            {visible.length} product{visible.length !== 1 && 's'}
          </p>
          <div className="grid">
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
