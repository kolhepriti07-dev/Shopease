import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { load, save } from '../lib/storage.js';

const StoreContext = createContext(null);

function usePersistentState(key, initial) {
  const [value, setValue] = useState(() => load(key, initial));
  useEffect(() => save(key, value), [key, value]);
  return [value, setValue];
}

export function StoreProvider({ children }) {
  // cart: [{ id, name, price, emoji, color, stock, qty }]
  const [cart, setCart] = usePersistentState('cart', []);
  // wishlist: [productId]
  const [wishlist, setWishlist] = usePersistentState('wishlist', []);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message) => {
    setToast({ message, key: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const addToCart = useCallback((product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, qty: Math.min(i.qty + qty, product.stock) } : i
        );
      }
      const { id, name, price, emoji, color, stock } = product;
      return [...prev, { id, name, price, emoji, color, stock, qty: Math.min(qty, stock) }];
    });
    notify(`Added “${product.name}” to cart`);
  }, [setCart, notify]);

  const updateQty = useCallback((id, qty) => {
    setCart((prev) =>
      prev.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(qty, i.stock)) } : i))
    );
  }, [setCart]);

  const removeFromCart = useCallback((id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, [setCart]);

  const clearCart = useCallback(() => setCart([]), [setCart]);

  const toggleWishlist = useCallback((product) => {
    const has = wishlist.includes(product.id);
    setWishlist((prev) =>
      has ? prev.filter((id) => id !== product.id) : [...prev, product.id]
    );
    notify(has ? 'Removed from wishlist' : `Saved “${product.name}” to wishlist`);
  }, [wishlist, setWishlist, notify]);

  const value = useMemo(() => {
    const cartCount = cart.reduce((n, i) => n + i.qty, 0);
    const subtotal = +cart.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2);
    return {
      cart, cartCount, subtotal, addToCart, updateQty, removeFromCart, clearCart,
      wishlist, toggleWishlist, isWishlisted: (id) => wishlist.includes(id),
      toast, notify,
    };
  }, [cart, wishlist, toast, addToCart, updateQty, removeFromCart, clearCart, toggleWishlist, notify]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
