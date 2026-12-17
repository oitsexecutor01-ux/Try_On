import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Truck,
  Shield,
  RotateCcw,
  Tag,
  TrendingUp,
  Clock,
  Award,
} from 'lucide-react';
import ProductCard from '../../components/storefront/ProductCard';
import ProductCardSkeleton from '../../components/storefront/ProductCardSkeleton';
import { fetchProducts } from '../../services/api';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';
import heroFallback from '../../assets/hero.png';

const CATEGORY_ACCENTS = [
  'from-stone-100 to-stone-200/70',
  'from-zinc-100 to-zinc-200/70',
  'from-neutral-100 to-stone-200/60',
  'from-slate-100 to-slate-200/70',
];

function ProductRowSection({ eyebrow, title, icon: Icon, viewAllTo, products, loading }) {
  if (!loading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-400">
            {Icon && <Icon className="h-3.5 w-3.5" />}
            {eyebrow}
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            {title}
          </h2>
        </div>
        <Link
          to={viewAllTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-900 transition hover:text-neutral-600"
        >
          View all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => <ProductCardSkeleton key={idx} />)
          : products.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const [trending, setTrending] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [bestSelling, setBestSelling] = useState([]);
  const [specialOffers, setSpecialOffers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHomepageData = async () => {
      setLoading(true);
      try {
        const [featuredRes, newestRes, bestRes, offersRes] = await Promise.all([
          fetchProducts({ status: 'active', sort: 'featured', limit: 4 }),
          fetchProducts({ status: 'active', sort: 'newest', limit: 4 }),
          fetchProducts({ status: 'active', sort: 'price_desc', limit: 4 }),
          fetchProducts({ status: 'active', onSale: 'true', sort: 'discount_desc', limit: 4 }),
        ]);

        setTrending(featuredRes.data || []);
        setNewArrivals(newestRes.data || []);
        setBestSelling(bestRes.data || []);
        setSpecialOffers(offersRes.data || []);
        setCategories(featuredRes.categoryCounts || []);
      } catch {
        // Keep empty state gracefully if API is unreachable
      } finally {
        setLoading(false);
      }
    };

    loadHomepageData();
  }, []);

  const heroProduct = trending[0] || newArrivals[0] || null;
  const heroImage = heroProduct
    ? optimizeCloudinaryUrl(heroProduct.mainImage || heroProduct.images?.[0]?.url, { width: 900 })
    : heroFallback;
  const heroDisplayPrice = heroProduct
    ? heroProduct.salePrice !== null &&
      heroProduct.salePrice !== undefined &&
      heroProduct.salePrice < heroProduct.regularPrice
      ? heroProduct.salePrice
      : heroProduct.regularPrice
    : null;

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-neutral-200/70 bg-gradient-to-b from-stone-50 to-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-neutral-600" />
              Season 01 — Modern Essentials
            </span>

            <h1 className="font-display mt-5 text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl">
              Refined essentials for everyday living.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-neutral-500 sm:text-lg">
              Discover timeless silhouettes, breathable natural fabrics, and architectural
              accessories showcased on clean studio pedestals.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Shop Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/categories"
                className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-800 transition hover:border-neutral-400 hover:bg-neutral-50"
              >
                Explore Categories
              </Link>
            </div>
          </div>

          {/* Hero Studio Showcase */}
          <div className="lg:col-span-5">
            <div className="relative flex aspect-square items-center justify-center rounded-3xl border border-neutral-200/80 bg-gradient-to-br from-stone-100 via-stone-100/60 to-stone-200/80 p-10 shadow-sm">
              <img
                src={heroImage}
                alt={heroProduct ? heroProduct.name : 'TRYON Featured Product'}
                className="h-full w-full object-contain drop-shadow-[0_24px_30px_rgba(15,23,42,0.16)] transition-transform duration-700 hover:scale-105"
              />
              {heroProduct && (
                <Link
                  to={`/product/${heroProduct.slug || heroProduct._id}`}
                  className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl border border-white/70 bg-white/85 px-4 py-3 backdrop-blur-md transition hover:bg-white"
                >
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                      Featured Piece
                    </p>
                    <p className="text-sm font-semibold text-neutral-900">{heroProduct.name}</p>
                  </div>
                  <span className="text-sm font-bold text-neutral-900">${heroDisplayPrice}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      {categories.length > 0 && (
        <section className="border-b border-neutral-200/70 bg-neutral-50/60">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  Browse By
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
                  Featured Categories
                </h2>
              </div>
              <Link
                to="/categories"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-900 transition hover:text-neutral-600"
              >
                All categories
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {categories.slice(0, 4).map((category, idx) => (
                <Link
                  key={category.name}
                  to={`/shop?category=${encodeURIComponent(category.name)}`}
                  className={`group rounded-2xl border border-neutral-200/80 bg-gradient-to-br ${
                    CATEGORY_ACCENTS[idx % CATEGORY_ACCENTS.length]
                  } p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-sm sm:p-6`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-neutral-900 sm:text-lg">
                      {category.name}
                    </h3>
                    <ArrowRight className="h-4 w-4 text-neutral-500 transition-transform group-hover:translate-x-1" />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-neutral-500">
                    {category.count} {category.count === 1 ? 'Product' : 'Products'}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending Products */}
      <ProductRowSection
        eyebrow="Popular Now"
        title="Trending Products"
        icon={TrendingUp}
        viewAllTo="/shop?sort=featured"
        products={trending}
        loading={loading}
      />

      {/* New Arrivals */}
      <ProductRowSection
        eyebrow="Just Landed"
        title="New Arrivals"
        icon={Clock}
        viewAllTo="/shop?sort=newest"
        products={newArrivals}
        loading={loading}
      />

      {/* Special Offers Banner + Discounted Products */}
      <section className="border-y border-neutral-200/70 bg-neutral-50/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-neutral-900 p-8 text-white sm:flex-row sm:items-center sm:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Tag className="h-3.5 w-3.5" />
                Special Offers
              </span>
              <h2 className="font-display mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Seasonal markdowns on signature pieces.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-neutral-300">
                Save on selected studio essentials with automatic discount pricing while supplies last.
              </p>
            </div>
            <Link
              to="/shop?onSale=true&sort=discount_desc"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-100"
            >
              Shop Offers
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {(loading || specialOffers.length > 0) && (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {loading
                ? Array.from({ length: 4 }).map((_, idx) => <ProductCardSkeleton key={idx} />)
                : specialOffers.map((product) => (
                    <ProductCard key={product._id || product.id} product={product} />
                  ))}
            </div>
          )}
        </div>
      </section>

      {/* Best Selling Products */}
      <ProductRowSection
        eyebrow="Customer Favorites"
        title="Best Selling Products"
        icon={Award}
        viewAllTo="/shop?sort=price_desc"
        products={bestSelling}
        loading={loading}
      />

      {/* Value Propositions */}
      <section className="border-t border-neutral-200/70">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">Express Delivery</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Complimentary tracked shipping on all orders above $200.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <RotateCcw className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">30-Day Returns</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Hassle-free exchanges and returns within 30 days of delivery.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">Quality Guarantee</h3>
                <p className="mt-1 text-sm text-neutral-500">
                  Crafted with certified materials and backed by a 2-year warranty.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
