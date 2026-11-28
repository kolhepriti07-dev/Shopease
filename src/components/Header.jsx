import { Link, NavLink } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';
import { useSession } from '../lib/authClient.js';

export default function Header() {
  const { cartCount, wishlist } = useStore();
  const { data: session, isPending } = useSession();
  const firstName = session?.user.name?.split(' ')[0];

  return (
    <header className="header">
      <div className="container header-inner">
        <Link to="/" className="logo">🛍️ ShopEase</Link>
        <nav className="nav">
          <NavLink to="/" end>Shop</NavLink>
          <NavLink to="/wishlist">
            Wishlist{wishlist.length > 0 && <span className="badge">{wishlist.length}</span>}
          </NavLink>
          {session && <NavLink to="/orders">Orders</NavLink>}
          <NavLink to="/cart" className="cart-link">
            🛒 Cart{cartCount > 0 && <span className="badge">{cartCount}</span>}
          </NavLink>
          {!isPending &&
            (session ? (
              <NavLink to="/account" className="account-link" title={session.user.email}>
                <span className="avatar">{(firstName?.[0] || '?').toUpperCase()}</span>
                <span className="hide-sm">{firstName}</span>
              </NavLink>
            ) : (
              <NavLink to="/login">Sign in</NavLink>
            ))}
        </nav>
      </div>
    </header>
  );
}
