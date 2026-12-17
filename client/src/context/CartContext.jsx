import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addToCartApi,
  clearCartApi,
  fetchCartApi,
  mergeCartApi,
  removeFromCartApi,
  updateCartItemApi,
} from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'tryon_guest_cart';

const getEffectivePrice = (product) => {
  const reg = Number(product?.regularPrice ?? product?.price ?? 0);
  const sale = product?.salePrice;
  if (sale !== null && sale !== undefined && Number(sale) < reg) {
    return Number(sale);
  }
  return reg;
};

const computeGuestCartSummary = (rawItems = []) => {
  let subtotal = 0;
  let regularSubtotal = 0;
  let totalItems = 0;

  const items = rawItems
    .filter((entry) => entry?.product?._id)
    .map((entry) => {
      const p = entry.product;
      const unitPrice = getEffectivePrice(p);
      const regularUnit = Number(p.regularPrice ?? unitPrice);
      const lineSubtotal = Number((unitPrice * entry.quantity).toFixed(2));

      subtotal += lineSubtotal;
      regularSubtotal += regularUnit * entry.quantity;
      totalItems += entry.quantity;

      return {
        product: p,
        quantity: entry.quantity,
        price: unitPrice,
        subtotal: lineSubtotal,
        isAvailable: Boolean(p.isActive !== false && (p.stock ?? 0) >= entry.quantity && (p.stock ?? 0) > 0),
      };
    });

  subtotal = Number(subtotal.toFixed(2));
  const discount = Number(Math.max(0, regularSubtotal - subtotal).toFixed(2));
  const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 15;
  const estimatedTotal = Number((subtotal + shipping).toFixed(2));

  return { items, totalItems, subtotal, discount, shipping, estimatedTotal };
};

const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items) => {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
};

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [cart, setCart] = useState(() => computeGuestCartSummary(readGuestCart()));
  const [loading, setLoading] = useState(false);

  const syncCartFromServer = useCallback(async () => {
    setLoading(true);
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const mergePayload = guestItems.map((item) => ({
          productId: item.product._id,
          quantity: item.quantity,
        }));
        const res = await mergeCartApi(mergePayload);
        localStorage.removeItem(GUEST_CART_KEY);
        setCart(res.data);
      } else {
        const res = await fetchCartApi();
        setCart(res.data);
      }
    } catch {
      // Keep current state on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      syncCartFromServer();
    } else {
      setCart(computeGuestCartSummary(readGuestCart()));
    }
  }, [isAuthenticated, authLoading, syncCartFromServer]);

  const addToCart = useCallback(
    async (product, quantity = 1) => {
      const qty = Number(quantity);
      if (!product?._id) {
        showToast('Unable to add this item to cart.', 'error');
        return false;
      }
      if (product.isActive === false) {
        showToast('This product is currently unavailable.', 'error');
        return false;
      }
      if ((product.stock ?? 0) <= 0) {
        showToast(`"${product.name}" is out of stock.`, 'error');
        return false;
      }
      if (!Number.isInteger(qty) || qty < 1) {
        showToast('Please select a valid quantity.', 'error');
        return false;
      }

      if (isAuthenticated) {
        try {
          const res = await addToCartApi(product._id, qty);
          setCart(res.data);
          showToast(`Added "${product.name}" to cart`);
          return true;
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to add to cart.', 'error');
          return false;
        }
      }

      // Guest localStorage cart
      const guestItems = readGuestCart();
      const existing = guestItems.find((item) => item.product._id === product._id);
      const nextQty = (existing ? existing.quantity : 0) + qty;

      if (nextQty > product.stock) {
        showToast(
          `Only ${product.stock} unit(s) of "${product.name}" available in stock.`,
          'error'
        );
        return false;
      }

      const nextItems = existing
        ? guestItems.map((item) =>
            item.product._id === product._id ? { product, quantity: nextQty } : item
          )
        : [...guestItems, { product, quantity: nextQty }];

      writeGuestCart(nextItems);
      setCart(computeGuestCartSummary(nextItems));
      showToast(`Added "${product.name}" to cart`);
      return true;
    },
    [isAuthenticated, showToast]
  );

  const updateQuantity = useCallback(
    async (productId, quantity) => {
      const qty = Number(quantity);
      if (isAuthenticated) {
        try {
          const res = await updateCartItemApi(productId, qty);
          setCart(res.data);
          return true;
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to update quantity.', 'error');
          return false;
        }
      }

      const guestItems = readGuestCart();
      if (qty <= 0) {
        const nextItems = guestItems.filter((item) => item.product._id !== productId);
        writeGuestCart(nextItems);
        setCart(computeGuestCartSummary(nextItems));
        return true;
      }

      const target = guestItems.find((item) => item.product._id === productId);
      if (!target) return false;
      if (qty > (target.product.stock ?? 0)) {
        showToast(
          `Only ${target.product.stock} unit(s) available in stock.`,
          'error'
        );
        return false;
      }

      const nextItems = guestItems.map((item) =>
        item.product._id === productId ? { ...item, quantity: qty } : item
      );
      writeGuestCart(nextItems);
      setCart(computeGuestCartSummary(nextItems));
      return true;
    },
    [isAuthenticated, showToast]
  );

  const removeFromCart = useCallback(
    async (productId) => {
      if (isAuthenticated) {
        try {
          const res = await removeFromCartApi(productId);
          setCart(res.data);
          showToast('Removed item from cart', 'info');
          return true;
        } catch (err) {
          showToast(err.response?.data?.message || 'Failed to remove item.', 'error');
          return false;
        }
      }

      const nextItems = readGuestCart().filter((item) => item.product._id !== productId);
      writeGuestCart(nextItems);
      setCart(computeGuestCartSummary(nextItems));
      showToast('Removed item from cart', 'info');
      return true;
    },
    [isAuthenticated, showToast]
  );

  const clearCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        const res = await clearCartApi();
        setCart(res.data);
        showToast('Cart cleared', 'info');
        return true;
      } catch (err) {
        showToast(err.response?.data?.message || 'Failed to clear cart.', 'error');
        return false;
      }
    }

    localStorage.removeItem(GUEST_CART_KEY);
    setCart(computeGuestCartSummary([]));
    showToast('Cart cleared', 'info');
    return true;
  }, [isAuthenticated, showToast]);

  return (
    <CartContext.Provider
      value={{
        cart,
        items: cart.items,
        totalItems: cart.totalItems,
        subtotal: cart.subtotal,
        discount: cart.discount,
        shipping: cart.shipping,
        estimatedTotal: cart.estimatedTotal,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        setCartData: setCart,
        refreshCart: syncCartFromServer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
