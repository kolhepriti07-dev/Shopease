export default function ProductImage({ product, size = 'md' }) {
  return (
    <div className={`product-img ${size}`} style={{ background: product.color }} aria-hidden="true">
      <span>{product.emoji}</span>
    </div>
  );
}
