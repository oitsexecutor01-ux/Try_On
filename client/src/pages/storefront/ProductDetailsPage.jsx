import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingBag,
  Check,
  Truck,
  Image as ImageIcon,
  ZoomIn,
  Minus,
  Plus,
  Heart,
  Camera,
  Scale,
} from 'lucide-react';
import { fetchProductById } from '../../services/api';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';
import { useToast } from '../../context/ToastContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCompare } from '../../context/CompareContext';
import TryNowModal from '../../components/storefront/TryNowModal';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [tryNowOpen, setTryNowOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchProductById(id);
        const data = res.data;
        setProduct(data);
        setSelectedImage(data.mainImage || data.images?.[0]?.url || '');
        setQuantity(1);
      } catch (err) {
        setError(err.response?.data?.message || 'Product not found.');
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [id]);

  const handleMouseMove = (e) => {
    if (!zoomActive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid animate-pulse grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="aspect-square rounded-3xl bg-stone-100 lg:col-span-7" />
          <div className="space-y-4 py-8 lg:col-span-5">
            <div className="h-4 w-32 rounded bg-neutral-200" />
            <div className="h-8 w-3/4 rounded bg-neutral-200" />
            <div className="h-6 w-28 rounded bg-neutral-200" />
            <div className="h-24 w-full rounded bg-neutral-200" />
            <div className="h-12 w-full rounded-full bg-neutral-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-neutral-900">{error || 'Product not found'}</p>
        <Link
          to="/shop"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Shop
        </Link>
      </div>
    );
  }

  const gallery = product.images?.length
    ? product.images
    : product.mainImage
    ? [{ url: product.mainImage, publicId: 'main' }]
    : [];

  const regularPrice = Number(product.regularPrice ?? 0);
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

  const maxStock = Math.max(0, Number(product.stock ?? 0));
  const mainOptimizedSrc = optimizeCloudinaryUrl(selectedImage, { width: 1200 });
  const wishlisted = isInWishlist(product._id);

  // Prefer dedicated background-removed transparent PNG for Try Now overlay
  const rawTryOnSrc =
    product.tryOnImage ||
    product.images?.find((img) => img.format === 'png' || img.format === 'webp')?.url ||
    product.mainImage ||
    selectedImage;
  const tryOnOverlaySrc = optimizeCloudinaryUrl(rawTryOnSrc, { width: 1000 });

  const handleAddToCart = async () => {
    if (maxStock <= 0) {
      showToast('This product is out of stock.', 'error');
      return;
    }
    if (quantity > maxStock) {
      showToast(`Only ${maxStock} unit(s) available in stock.`, 'error');
      return;
    }
    await addToCart(product, quantity);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/shop"
        className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-neutral-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Shop
      </Link>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Transparent Image Studio Showcase with Hover/Click Magnification */}
        <div className="space-y-4 lg:col-span-7">
          <div
            onMouseEnter={() => setZoomActive(true)}
            onMouseLeave={() => setZoomActive(false)}
            onMouseMove={handleMouseMove}
            onClick={() => setZoomActive((prev) => !prev)}
            className="relative flex aspect-square cursor-zoom-in items-center justify-center overflow-hidden rounded-3xl border border-neutral-200/80 bg-gradient-to-b from-stone-100/90 via-stone-100/50 to-stone-200/70 p-10 sm:p-16"
          >
            {discountPct > 0 && (
              <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
                -{discountPct}% OFF
              </span>
            )}

            <span className="pointer-events-none absolute right-4 top-4 z-10 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-neutral-600 shadow-2xs backdrop-blur-xs">
              <ZoomIn className="h-3.5 w-3.5" />
              {zoomActive ? 'Zoomed' : 'Hover to zoom'}
            </span>

            {mainOptimizedSrc ? (
              <img
                key={mainOptimizedSrc}
                src={mainOptimizedSrc}
                alt={product.name}
                style={{
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: zoomActive ? 'scale(1.75)' : 'scale(1)',
                }}
                className="h-full w-full object-contain drop-shadow-[0_24px_30px_rgba(15,23,42,0.14)] transition-transform duration-300 ease-out"
              />
            ) : (
              <ImageIcon className="h-16 w-16 text-neutral-300" />
            )}
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {gallery.map((img) => {
                const isSelected = img.url === selectedImage;
                const thumbSrc = optimizeCloudinaryUrl(img.url, { width: 320 });
                return (
                  <button
                    key={img.publicId || img.url}
                    type="button"
                    onClick={() => setSelectedImage(img.url)}
                    className={`flex aspect-square items-center justify-center rounded-2xl border bg-gradient-to-b from-stone-100/90 to-stone-200/70 p-2.5 transition ${
                      isSelected
                        ? 'border-neutral-900 ring-1 ring-neutral-900'
                        : 'border-neutral-200/80 hover:border-neutral-400'
                    }`}
                  >
                    <img
                      src={thumbSrc}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col justify-center lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-400">
            <span>{product.brand}</span>
            <span>•</span>
            <Link
              to={`/shop?category=${encodeURIComponent(product.category)}`}
              className="hover:text-neutral-700"
            >
              {product.category}
            </Link>
            {product.subcategory && (
              <>
                <span>•</span>
                <span>{product.subcategory}</span>
              </>
            )}
          </div>

          <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-neutral-900">
            {product.name}
          </h1>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-neutral-900">${displayPrice}</span>
            {hasDiscount && (
              <>
                <span className="text-base text-neutral-400 line-through">${regularPrice}</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Save {discountPct}%
                </span>
              </>
            )}
          </div>

          <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-neutral-600">
            {product.description}
          </p>

          {/* SKU, Dimensions & Stock */}
          <div className="mt-6 space-y-2 rounded-2xl border border-neutral-200 bg-neutral-50/70 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-neutral-500">SKU: {product.sku}</span>
              <span
                className={`font-semibold ${
                  maxStock <= 0
                    ? 'text-red-600'
                    : maxStock <= 5
                    ? 'text-amber-600'
                    : 'text-emerald-600'
                }`}
              >
                {maxStock <= 0
                  ? 'Out of Stock'
                  : maxStock <= 5
                  ? `Low Stock (${maxStock} left)`
                  : `In Stock (${maxStock} available)`}
              </span>
            </div>
            {(product.width || product.height || product.depth) && (
              <div className="flex items-center justify-between border-t border-neutral-200/70 pt-2 text-neutral-600">
                <span>Dimensions (W × H × D)</span>
                <span className="font-semibold text-neutral-800">
                  {[product.width, product.height, product.depth]
                    .map((d) => (d !== null && d !== undefined ? d : '–'))
                    .join(' × ')}{' '}
                  {product.dimensionUnit || 'cm'}
                </span>
              </div>
            )}
          </div>

          {/* Quantity Selector */}
          <div className="mt-6">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-neutral-700">
              Quantity
            </label>
            <div className="inline-flex items-center rounded-full border border-neutral-200 bg-white p-1">
              <button
                type="button"
                disabled={quantity <= 1 || maxStock <= 0}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-semibold text-neutral-900">
                {maxStock > 0 ? quantity : 0}
              </span>
              <button
                type="button"
                disabled={quantity >= maxStock || maxStock <= 0}
                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Add to Cart + Wishlist */}
          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              disabled={maxStock <= 0 || product.isActive === false}
              onClick={handleAddToCart}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-neutral-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" />
              {maxStock > 0 ? `Add to Cart — $${(displayPrice * quantity).toFixed(2)}` : 'Out of Stock'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              aria-label="Toggle wishlist"
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition ${
                wishlisted
                  ? 'border-red-200 bg-red-50 text-red-500'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
              }`}
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-red-500' : ''}`} />
            </button>
          </div>

          {/* Try Now & Compare Buttons */}
          <div className="mt-3 flex items-center gap-2.5">
            {tryOnOverlaySrc && (
              <button
                type="button"
                onClick={() => setTryNowOpen(true)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border border-neutral-900 bg-white px-5 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-900 hover:text-white"
              >
                <Camera className="h-4 w-4" />
                Try Now in Your Space
              </button>
            )}

            <button
              type="button"
              onClick={() => toggleCompare(product)}
              className={`inline-flex items-center justify-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                isInCompare(product._id)
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
              }`}
            >
              <Scale className="h-4 w-4" />
              {isInCompare(product._id) ? 'Comparing' : 'Compare'}
            </button>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-neutral-200 pt-6 text-xs text-neutral-500">
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              {maxStock > 0 ? 'Ready for dispatch within 24 hours' : 'Restocking soon'}
            </p>
            <p className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-neutral-600" />
              Free express shipping on orders over $200
            </p>
          </div>
        </div>
      </div>

      <TryNowModal
        isOpen={tryNowOpen}
        onClose={() => setTryNowOpen(false)}
        product={product}
        overlayImageSrc={tryOnOverlaySrc}
      />
    </div>
  );
}
