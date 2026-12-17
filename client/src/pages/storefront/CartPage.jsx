import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  ArrowLeft,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';

export default function CartPage() {
  const navigate = useNavigate();
  const {
    items,
    totalItems,
    subtotal,
    discount,
    shipping,
    estimatedTotal,
    loading,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const handleClearCart = async () => {
    const confirmed = window.confirm('Are you sure you want to remove all items from your cart?');
    if (!confirmed) return;
    await clearCart();
  };

  if (loading && items.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading your cart...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-900">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {totalItems > 0
              ? `You have ${totalItems} ${totalItems === 1 ? 'item' : 'items'} in your cart.`
              : 'Review your selected items before proceeding to checkout.'}
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex items-center gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Continue Shopping
            </Link>
            <button
              type="button"
              onClick={handleClearCart}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Cart
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-6 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
            <ShoppingBag className="h-8 w-8" />
          </div>
          <h2 className="font-display mt-5 text-xl font-bold text-neutral-900">
            Your shopping cart is empty
          </h2>
          <p className="mt-2 max-w-sm text-sm text-neutral-500">
            Explore our collection of modern essentials and add your favorite pieces to your cart.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Continue Shopping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Cart Items */}
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const p = item.product;
              const imgSrc = optimizeCloudinaryUrl(
                p.mainImage || p.images?.[0]?.url || p.image,
                { width: 320 }
              );
              const maxStock = p.stock ?? 0;

              return (
                <div
                  key={p._id}
                  className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5"
                >
                  <Link
                    to={`/product/${p.slug || p._id}`}
                    className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl border border-neutral-200/70 bg-gradient-to-b from-stone-100 to-stone-200/70 p-3"
                  >
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={p.name}
                        className="h-full w-full object-contain drop-shadow-sm"
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-neutral-300" />
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        {p.brand || p.category}
                      </p>
                      <Link
                        to={`/product/${p.slug || p._id}`}
                        className="mt-0.5 block truncate text-sm font-semibold text-neutral-900 hover:underline"
                      >
                        {p.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                        {p.sku && <span className="font-mono">SKU: {p.sku}</span>}
                        <span>Unit: ${item.price.toFixed(2)}</span>
                      </div>
                      {!item.isAvailable && (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          Unavailable or exceeds current stock ({maxStock} left)
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="inline-flex items-center rounded-full border border-neutral-200 px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(p._id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1 text-neutral-500 transition hover:text-neutral-900"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-neutral-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= maxStock}
                          onClick={() => updateQuantity(p._id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1 text-neutral-500 transition hover:text-neutral-900 disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="w-20 text-right text-sm font-semibold text-neutral-900">
                        ${item.subtotal.toFixed(2)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeFromCart(p._id)}
                        aria-label={`Remove ${p.name}`}
                        className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6">
              <h2 className="font-display text-lg font-bold text-neutral-900">Order Summary</h2>
              <div className="mt-5 space-y-3 border-b border-neutral-200 pb-5 text-sm">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span className="font-medium text-neutral-900">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount Savings</span>
                    <span className="font-medium">-${discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>Estimated Shipping</span>
                  <span
                    className={`font-medium ${
                      shipping === 0 ? 'text-emerald-700' : 'text-neutral-900'
                    }`}
                  >
                    {shipping === 0 ? 'Complimentary' : `$${shipping.toFixed(2)}`}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex justify-between text-base font-bold text-neutral-900">
                <span>Estimated Total</span>
                <span>${estimatedTotal.toFixed(2)}</span>
              </div>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                to="/shop"
                className="mt-3 block w-full rounded-full border border-neutral-200 bg-white py-2.5 text-center text-xs font-semibold text-neutral-700 transition hover:border-neutral-400"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
