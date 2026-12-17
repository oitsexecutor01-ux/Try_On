import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  AlertCircle,
} from 'lucide-react';
import ProductCard from '../../components/storefront/ProductCard';
import ProductCardSkeleton from '../../components/storefront/ProductCardSkeleton';
import ShopFilterSidebar from '../../components/storefront/ShopFilterSidebar';
import { fetchProducts } from '../../services/api';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'discount_desc', label: 'Highest Discount' },
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [categoryCounts, setCategoryCounts] = useState([]);
  const [brands, setBrands] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const appliedFilters = useMemo(
    () => ({
      search: searchParams.get('search') || '',
      category: searchParams.get('category') || '',
      subcategory: searchParams.get('subcategory') || '',
      brand: searchParams.get('brand') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      inStock: searchParams.get('inStock') || '',
      minDiscount: searchParams.get('minDiscount') || '',
      onSale: searchParams.get('onSale') || '',
      sort: searchParams.get('sort') || 'newest',
      page: Number(searchParams.get('page')) || 1,
    }),
    [searchParams]
  );

  useEffect(() => {
    const loadCatalog = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetchProducts({
          ...appliedFilters,
          status: 'active',
          limit: 12,
        });
        setProducts(res.data || []);
        setCategoryCounts(res.categoryCounts || []);
        setBrands(res.brands || []);
        setPagination(res.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 });
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load products right now.');
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    loadCatalog();
  }, [appliedFilters]);

  const updateUrlParams = (nextFilters) => {
    const params = new URLSearchParams();
    Object.entries(nextFilters).forEach(([key, val]) => {
      if (val !== '' && val !== null && val !== undefined && !(key === 'page' && val <= 1)) {
        params.set(key, String(val));
      }
    });
    setSearchParams(params);
  };

  const handleApplyFilters = (draft) => {
    updateUrlParams({ ...draft, search: appliedFilters.search, sort: appliedFilters.sort, page: 1 });
    setMobileDrawerOpen(false);
  };

  const handleClearFilters = () => {
    updateUrlParams({ sort: appliedFilters.sort });
    setMobileDrawerOpen(false);
  };

  const removeSingleFilter = (key) => {
    updateUrlParams({ ...appliedFilters, [key]: '', page: 1 });
  };

  const activeChips = [
    appliedFilters.search && { key: 'search', label: `Search: "${appliedFilters.search}"` },
    appliedFilters.category && { key: 'category', label: `Category: ${appliedFilters.category}` },
    appliedFilters.subcategory && {
      key: 'subcategory',
      label: `Subcategory: ${appliedFilters.subcategory}`,
    },
    appliedFilters.brand && { key: 'brand', label: `Brand: ${appliedFilters.brand}` },
    appliedFilters.minPrice && { key: 'minPrice', label: `Min $${appliedFilters.minPrice}` },
    appliedFilters.maxPrice && { key: 'maxPrice', label: `Max $${appliedFilters.maxPrice}` },
    appliedFilters.inStock === 'true' && { key: 'inStock', label: 'In Stock Only' },
    appliedFilters.onSale === 'true' && { key: 'onSale', label: 'On Sale' },
    appliedFilters.minDiscount && {
      key: 'minDiscount',
      label: `${appliedFilters.minDiscount}%+ Off`,
    },
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Catalog
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            {appliedFilters.category || 'All Products'}
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            {pagination.total} {pagination.total === 1 ? 'product' : 'products'} available
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-400 lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeChips.length > 0 ? `(${activeChips.length})` : ''}
          </button>

          <select
            value={appliedFilters.sort}
            onChange={(e) =>
              updateUrlParams({ ...appliedFilters, sort: e.target.value, page: 1 })
            }
            aria-label="Sort products"
            className="h-9 rounded-full border border-neutral-200 bg-white px-4 text-xs font-medium text-neutral-800 focus:border-neutral-900 focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => removeSingleFilter(chip.key)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-100"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-xs font-semibold text-neutral-500 underline-offset-2 hover:text-neutral-900 hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Main Layout: Sidebar + Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-28 rounded-2xl border border-neutral-200 bg-white p-5">
            <ShopFilterSidebar
              appliedFilters={appliedFilters}
              categoryCounts={categoryCounts}
              brands={brands}
              onApply={handleApplyFilters}
              onClear={handleClearFilters}
            />
          </div>
        </aside>

        {/* Product Grid Area */}
        <div className="lg:col-span-9">
          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-6 py-16 text-center">
              <PackageOpen className="h-9 w-9 text-neutral-400" />
              <p className="mt-3 text-base font-semibold text-neutral-900">No products found</p>
              <p className="mt-1 max-w-sm text-xs text-neutral-500">
                We couldn&apos;t find any active products matching your search or filter criteria.
              </p>
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-5 rounded-full bg-neutral-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* 2 cols on mobile & tablet, 4 cols on desktop */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product._id || product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-between border-t border-neutral-200 pt-6 text-xs text-neutral-600">
                  <span>
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() =>
                        updateUrlParams({ ...appliedFilters, page: pagination.page - 1 })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-3.5 py-1.5 font-medium transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() =>
                        updateUrlParams({ ...appliedFilters, page: pagination.page + 1 })
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-3.5 py-1.5 font-medium transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-full w-80 max-w-full flex-col overflow-y-auto bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-neutral-900">
                Filter Catalog
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ShopFilterSidebar
              appliedFilters={appliedFilters}
              categoryCounts={categoryCounts}
              brands={brands}
              onApply={handleApplyFilters}
              onClear={handleClearFilters}
            />
          </div>
        </div>
      )}
    </div>
  );
}
