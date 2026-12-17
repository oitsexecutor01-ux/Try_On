import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addToWishlistApi,
  fetchWishlistApi,
  moveWishlistToCartApi,
  removeFromWishlistApi,
} from '../services/api';
import { useAuth } from './AuthContext';
import { useCart } from './CartContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);
const GUEST_WISHLIST_KEY = 'tryon_guest_wishlist';

const readGuestWishlist = () => {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeGuestWishlist = (products) => {
  localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(products));
};

export function WishlistProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { setCartData, addToCart } = useCart();
  const { showToast } = useToast();

  const [products, setProducts] = useState(() => readGuestWishlist());
  const [loading, setLoading] = useState(false);

  const syncWishlistFromServer = useCallback(async () => {
    setLoading(true);
    try {
      const guestItems = readGuestWishlist();
      if (guestItems.length > 0) {
        for (const p of guestItems) {
          if (p?._id) {
            await addToWishlistApi(p._id).catch(() => {});
          }
        }
        localStorage.removeItem(GUEST_WISHLIST_KEY);
      }
      const res = await fetchWishlistApi();
      setProducts(res.data?.products || []);
    } catch {
      // Keep current state on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      syncWishlistFromServer();
    } else {
      setProducts(readGuestWishlist());
    }
  }, [isAuthenticated, authLoading, syncWishlistFromServer]);

  const isInWishlist = useCallback(
    (productId) => products.some((p) => p._id === productId),
    [products]
  );

  const addToWishlist = useCallback(
    async (product) => {
      if (!product?._id) return false;
      if (isInWishlist(product._id)) {
        showToast(`"${product.name}" is already in your wishlist`, 'info');
        return true;
      }

      if (isAuthenticated) {
        try {
          const res = await addToWishlistApi(product._id);
          setProducts(res.data?.products || []);
          showToast(`Saved "${product.name}" to wishlist`);
          return true;
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to save to wishlist.', 'error');
          return false;
        }
      }

      const next = [...readGuestWishlist().filter((p) => p._id !== product._id), product];
      writeGuestWishlist(next);
      setProducts(next);
      showToast(`Saved "${product.name}" to wishlist`);
      return true;
    },
    [isAuthenticated, isInWishlist, showToast]
  );

  const removeFromWishlist = useCallback(
    async (productId) => {
      if (isAuthenticated) {
        try {
          const res = await removeFromWishlistApi(productId);
          setProducts(res.data?.products || []);
          showToast('Removed from wishlist', 'info');
          return true;
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to remove from wishlist.', 'error');
          return false;
        }
      }

      const next = readGuestWishlist().filter((p) => p._id !== productId);
      writeGuestWishlist(next);
      setProducts(next);
      showToast('Removed from wishlist', 'info');
      return true;
    },
    [isAuthenticated, showToast]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      if (!product?._id) return false;
      if (isInWishlist(product._id)) {
        return removeFromWishlist(product._id);
      }
      return addToWishlist(product);
    },
    [isInWishlist, addToWishlist, removeFromWishlist]
  );

  const moveToCart = useCallback(
    async (product) => {
      if (!product?._id) return false;

      if (isAuthenticated) {
        try {
          const res = await moveWishlistToCartApi(product._id, 1);
          setCartData(res.data.cart);
          setProducts(res.data.wishlist?.products || []);
          showToast(`Moved "${product.name}" to cart`);
          return true;
        } catch (err) {
          showToast(err.response?.data?.message || 'Unable to move item to cart.', 'error');
          return false;
        }
      }

      const added = await addToCart(product, 1);
      if (added) {
        const next = readGuestWishlist().filter((p) => p._id !== product._id);
        writeGuestWishlist(next);
        setProducts(next);
      }
      return added;
    },
    [isAuthenticated, setCartData, addToCart, showToast]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlist: products,
        wishlistCount: products.length,
        loading,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        moveToCart,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
