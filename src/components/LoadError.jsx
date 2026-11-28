export default function LoadError({ message }) {
  return (
    <div className="empty">
      <h2>Couldn’t load this page</h2>
      <p className="muted">{message}</p>
      <button className="btn" onClick={() => window.location.reload()}>Try again</button>
    </div>
  );
}
