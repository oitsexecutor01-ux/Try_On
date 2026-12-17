import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Image as ImageIcon, Scale } from 'lucide-react';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCompare } from '../../context/CompareContext';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();

  const productId = product.slug || product._id || product.id;
  const rawImage = product.mainImage || product.images?.[0]?.url || product.image;
  const imageSrc = optimizeCloudinaryUrl(rawImage, { width: 640 });

  const regularPrice = Number(product.regularPrice ?? product.price ?? 0);
  const salePrice = product.salePrice;
  const hasDiscount =
    salePrice !== null && salePrice !== undefined && Number(salePrice) < regularPrice;
  const displayPrice = hasDiscount ? Number(salePrice) : regularPrice;
  const discountPct =
    hasDiscount && product.discountPercentage > 0
      ? product.discountPercentage
      : hasDiscount && regularPrice > 0
      ? Math.round(((regularPrice - Number(salePrice)) / regularPrice) * 100)
      : 0;

  const stock = product.stock ?? 0;
  const isOutOfStock = stock <= 0 || product.isActive === false;
  const isLowStock = stock > 0 && stock <= 5;
  const wishlisted = isInWishlist(product._id);
  const compared = isInCompare(product._id);

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, 1);
  };

  return (
    <div className="group flex flex-col">
      {/* Transparent PNG/WebP studio pedestal — uses object-contain to preserve transparency */}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-neutral-200/70 bg-gradient-to-b from-stone-100/90 via-stone-100/50 to-stone-200/70 transition-all duration-300 group-hover:border-neutral-300 group-hover:shadow-md">
        <Link
          to={`/product/${productId}`}
          className="flex h-full w-full items-center justify-center p-5 sm:p-6"
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.12)] transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <ImageIcon className="h-10 w-10 text-neutral-300" />
          )}
        </Link>

        {/* Top-left Discount / Badge */}
        {discountPct > 0 ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-neutral-900 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white shadow-xs">
            -{discountPct}%
          </span>
        ) : product.badge ? (
          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium tracking-wide text-neutral-800 shadow-xs backdrop-blur-xs">
            {product.badge}
          </span>
        ) : null}

        {/* Top-right Wishlist & Compare Buttons */}
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
              wishlisted
                ? 'border-red-200 bg-red-50 text-red-500'
                : 'border-white/70 bg-white/85 text-neutral-600 hover:bg-white hover:text-neutral-900'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-red-500' : ''}`} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(product);
            }}
            title={compared ? 'Remove from comparison' : 'Add to compare'}
            aria-label={compared ? 'Remove from comparison' : 'Add to compare'}
            className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
              compared
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-white/70 bg-white/85 text-neutral-600 hover:bg-white hover:text-neutral-900'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Product Meta */}
      <div className="mt-3 flex flex-1 flex-col justify-between gap-2">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              {product.brand || product.category}
            </p>
            <span
              className={`shrink-0 text-[11px] font-medium ${
                isOutOfStock
                  ? 'text-red-600'
                  : isLowStock
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
            >
              {isOutOfStock ? 'Out of stock' : isLowStock ? `Only ${stock} left` : 'In stock'}
            </span>
          </div>

          <Link
            to={`/product/${productId}`}
            className="mt-1 line-clamp-1 block text-sm font-semibold text-neutral-900 transition-colors hover:text-neutral-600"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-bold text-neutral-900">${displayPrice}</span>
            {hasDiscount && (
              <span className="text-xs text-neutral-400 line-through">${regularPrice}</span>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-neutral-800 transition hover:border-neutral-900 hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingBag className="h-3 w-3" />
            <span>{isOutOfStock ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
