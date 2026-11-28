import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../lib/authClient.js';

/** Renders children for signed-in users; otherwise sends them to sign in and back. */
export default function RequireAuth({ children }) {
  const { data, isPending } = useSession();
  const location = useLocation();

  if (isPending) return <p className="muted center">Loading…</p>;
  if (!data) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  return children;
}
