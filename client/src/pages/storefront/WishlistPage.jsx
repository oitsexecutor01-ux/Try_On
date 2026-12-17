import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2, ArrowRight, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';

export default function WishlistPage() {
  const { wishlist, wishlistCount, loading, removeFromWishlist, moveToCart } = useWishlist();

  if (loading && wishlist.length === 0) {
    return (
      <div className="flex h-80 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading your wishlist...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-neutral-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Saved Items
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-neutral-900">
          My Wishlist ({wishlistCount})
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Save your favorite pieces and move them to your cart whenever you&apos;re ready.
        </p>
      </div>

      {wishlist.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-6 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
            <Heart className="h-8 w-8" />
          </div>
          <h2 className="font-display mt-5 text-xl font-bold text-neutral-900">
            Your wishlist is empty
          </h2>
          <p className="mt-2 max-w-sm text-sm text-neutral-500">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Explore Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {wishlist.map((product) => {
            const imgSrc = optimizeCloudinaryUrl(
              product.mainImage || product.images?.[0]?.url || product.image,
              { width: 640 }
            );
            const regularPrice = Number(product.regularPrice ?? 0);
            const salePrice = product.salePrice;
            const hasDiscount =
              salePrice !== null && salePrice !== undefined && Number(salePrice) < regularPrice;
            const displayPrice = hasDiscount ? Number(salePrice) : regularPrice;
            const isOutOfStock = (product.stock ?? 0) <= 0 || product.isActive === false;

            return (
              <div
                key={product._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white"
              >
                <Link
                  to={`/product/${product.slug || product._id}`}
                  className="relative flex aspect-[4/5] items-center justify-center bg-gradient-to-b from-stone-100/90 via-stone-100/50 to-stone-200/70 p-6"
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.12)]"
                    />
                  ) : (
                    <ImageIcon className="h-10 w-10 text-neutral-300" />
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                      {product.brand || product.category}
                    </p>
                    <Link
                      to={`/product/${product.slug || product._id}`}
                      className="mt-1 line-clamp-1 block text-sm font-semibold text-neutral-900 hover:underline"
                    >
                      {product.name}
                    </Link>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-sm font-bold text-neutral-900">${displayPrice}</span>
                      {hasDiscount && (
                        <span className="text-xs text-neutral-400 line-through">
                          ${regularPrice}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => moveToCart(product)}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {isOutOfStock ? 'Out of Stock' : 'Move to Cart'}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeFromWishlist(product._id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
