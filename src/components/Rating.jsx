export default function Rating({ value }) {
  const full = Math.round(value);
  return (
    <span className="rating" title={`${value} out of 5`}>
      {'★'.repeat(full)}<span className="muted">{'★'.repeat(5 - full)}</span> {value.toFixed(1)}
    </span>
  );
}
