import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Trash2,
  ShoppingBag,
  Star,
  ArrowRight,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { useCart } from '../../context/CartContext';
import { compareProductsApi } from '../../services/api';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';

export default function ComparePage() {
  const { compareItems, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [diffOnly, setDiffOnly] = useState(false);

  const compareIdsKey = compareItems.map((item) => item._id).join(',');

  useEffect(() => {
    const ids = compareIdsKey ? compareIdsKey.split(',') : [];
    if (ids.length === 0) {
      setProducts([]);
      return;
    }

    const loadCompared = async () => {
      setLoading(true);
      try {
        const res = await compareProductsApi(ids);
        setProducts(res.data || []);
      } catch {
        setProducts(compareItems);
      } finally {
        setLoading(false);
      }
    };

    loadCompared();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareIdsKey]);

  const handleClearAll = () => {
    if (!window.confirm('Remove all products from comparison?')) return;
    clearCompare();
  };

  // Build comparison rows dynamically
  const comparisonRows = useMemo(() => {
    if (products.length === 0) return [];

    const getEffectivePrice = (p) => {
      const reg = Number(p.regularPrice ?? 0);
      const sale = p.salePrice;
      return sale !== null && sale !== undefined && Number(sale) < reg ? Number(sale) : reg;
    };

    const getDimensions = (p) => {
      if (p.width == null && p.height == null && p.depth == null) return '—';
      return `${[p.width ?? '–', p.height ?? '–', p.depth ?? '–'].join(' × ')} ${
        p.dimensionUnit || 'cm'
      }`;
    };

    const specKeys = [];
    const seenKeys = new Set();
    products.forEach((p) => {
      (p.specifications || []).forEach((s) => {
        if (s.key && !seenKeys.has(s.key)) {
          seenKeys.add(s.key);
          specKeys.push(s.key);
        }
      });
    });

    const baseRows = [
      {
        label: 'Brand',
        values: products.map((p) => p.brand || '—'),
      },
      {
        label: 'Category',
        values: products.map((p) =>
          p.subcategory ? `${p.category} (${p.subcategory})` : p.category || '—'
        ),
      },
      {
        label: 'Price',
        values: products.map((p) => `$${getEffectivePrice(p)}`),
      },
      {
        label: 'Dimensions',
        values: products.map(getDimensions),
      },
      {
        label: 'Warranty',
        values: products.map((p) => p.warranty || '—'),
      },
      {
        label: 'Customer Rating',
        values: products.map((p) =>
          p.rating > 0 ? `${Number(p.rating).toFixed(1)} / 5` : 'No ratings yet'
        ),
        isRating: true,
      },
      {
        label: 'Availability',
        values: products.map((p) =>
          (p.stock ?? 0) > 0 ? `In Stock (${p.stock})` : 'Out of Stock'
        ),
      },
      ...specKeys.map((specKey) => ({
        label: specKey,
        values: products.map((p) => {
          const found = (p.specifications || []).find((s) => s.key === specKey);
          return found?.value || '—';
        }),
      })),
    ];

    return baseRows.map((row) => {
      const uniqueVals = new Set(row.values.map((v) => String(v).toLowerCase()));
      return {
        ...row,
        hasDifference: products.length > 1 && uniqueVals.size > 1,
      };
    });
  }, [products]);

  const visibleRows = diffOnly
    ? comparisonRows.filter((row) => row.hasDifference)
    : comparisonRows;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Side-by-Side
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-neutral-900">
            Compare Products ({products.length}/4)
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Compare dimensions, warranty, pricing, and specifications across up to 4 products.
          </p>
        </div>

        {products.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {products.length > 1 && (
              <label className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700">
                <input
                  type="checkbox"
                  checked={diffOnly}
                  onChange={(e) => setDiffOnly(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                />
                <span>Highlight Differences Only</span>
              </label>
            )}
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="mt-8 grid animate-pulse grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: Math.max(2, compareItems.length) }).map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-stone-100" />
          ))}
        </div>
      ) : products.length === 0 ? (
        /* Empty State */
        <div className="mt-12 flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-6 py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-500">
            <Scale className="h-8 w-8" />
          </div>
          <h2 className="font-display mt-5 text-xl font-bold text-neutral-900">
            No products selected for comparison
          </h2>
          <p className="mt-2 max-w-sm text-sm text-neutral-500">
            Tap the compare icon on any product card or product details page to compare up to 4
            appliances side by side.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Browse Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        /* Responsive Comparison Table */
        <div className="mt-8 overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
          <table className="w-full min-w-[680px] table-fixed border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50/60">
                <th className="w-44 p-5 align-top text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Product
                </th>

                {products.map((product) => {
                  const imgSrc = optimizeCloudinaryUrl(
                    product.mainImage || product.images?.[0]?.url,
                    { width: 400 }
                  );
                  const reg = Number(product.regularPrice ?? 0);
                  const sale = product.salePrice;
                  const hasDisc = sale !== null && sale !== undefined && Number(sale) < reg;
                  const price = hasDisc ? Number(sale) : reg;
                  const outOfStock = (product.stock ?? 0) <= 0;

                  return (
                    <th key={product._id} className="w-56 border-l border-neutral-200 p-5 align-top font-normal">
                      <div className="flex flex-col">
                        <div className="relative flex aspect-[4/3] items-center justify-center rounded-xl border border-neutral-200/70 bg-gradient-to-b from-stone-100 to-stone-200/70 p-4">
                          <Link
                            to={`/product/${product.slug || product._id}`}
                            className="flex h-full w-full items-center justify-center"
                          >
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={product.name}
                                className="h-full w-full object-contain drop-shadow-sm"
                              />
                            ) : (
                              <ImageIcon className="h-8 w-8 text-neutral-300" />
                            )}
                          </Link>

                          <button
                            type="button"
                            onClick={() => removeFromCompare(product._id)}
                            title="Remove product"
                            aria-label={`Remove ${product.name}`}
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-neutral-500 shadow-2xs transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <Link
                          to={`/product/${product.slug || product._id}`}
                          className="mt-3 line-clamp-2 text-sm font-semibold text-neutral-900 hover:underline"
                        >
                          {product.name}
                        </Link>

                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="text-base font-bold text-neutral-900">${price}</span>
                          {hasDisc && (
                            <span className="text-xs text-neutral-400 line-through">${reg}</span>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => addToCart(product, 1)}
                          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-neutral-900 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          {outOfStock ? 'Out of Stock' : 'Add to Cart'}
                        </button>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100">
              {visibleRows.map((row) => (
                <tr
                  key={row.label}
                  className={row.hasDifference ? 'bg-amber-50/45' : 'bg-white'}
                >
                  <td className="p-4 text-xs font-semibold text-neutral-700">
                    <div className="flex items-center gap-1.5">
                      <span>{row.label}</span>
                      {row.hasDifference && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          <Sparkles className="h-2.5 w-2.5" />
                          Diff
                        </span>
                      )}
                    </div>
                  </td>

                  {row.values.map((val, idx) => (
                    <td
                      key={`${row.label}-${idx}`}
                      className="border-l border-neutral-200 p-4 text-xs text-neutral-700"
                    >
                      {row.isRating && products[idx]?.rating > 0 ? (
                        <span className="inline-flex items-center gap-1 font-medium text-neutral-900">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {val}
                        </span>
                      ) : (
                        val
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
