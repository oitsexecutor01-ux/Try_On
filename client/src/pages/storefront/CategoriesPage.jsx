import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, FolderOpen } from 'lucide-react';
import { fetchProducts } from '../../services/api';

const ACCENTS = [
  'from-stone-100 to-stone-200/70',
  'from-zinc-100 to-zinc-200/70',
  'from-neutral-100 to-stone-200/60',
  'from-slate-100 to-slate-200/70',
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCategories = async () => {
      setLoading(true);
      try {
        const res = await fetchProducts({ status: 'active', limit: 1 });
        setCategories(res.categoryCounts || []);
      } catch {
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };
    loadCategories();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-neutral-200 pb-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
          Collections
        </p>
        <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
          Categories
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-500">
          Browse curated product lines organized by garment type, subcategory, and live availability.
        </p>
      </div>

      {loading ? (
        <div className="flex h-60 items-center justify-center gap-2 text-sm text-neutral-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white px-6 py-16 text-center">
          <FolderOpen className="h-8 w-8 text-neutral-400" />
          <p className="mt-3 text-sm font-semibold text-neutral-900">No active categories yet</p>
          <p className="mt-1 text-xs text-neutral-500">
            Categories appear automatically as soon as active products are added.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {categories.map((category, idx) => (
            <div
              key={category.name}
              className={`group flex flex-col justify-between rounded-3xl border border-neutral-200/80 bg-gradient-to-br ${
                ACCENTS[idx % ACCENTS.length]
              } p-8 transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-md`}
            >
              <div>
                <span className="inline-block rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-neutral-700">
                  {category.count} {category.count === 1 ? 'Product' : 'Products'}
                </span>
                <h2 className="font-display mt-4 text-2xl font-bold text-neutral-900">
                  {category.name}
                </h2>

                {category.subcategories?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {category.subcategories.map((sub) => (
                      <Link
                        key={sub}
                        to={`/shop?category=${encodeURIComponent(
                          category.name
                        )}&subcategory=${encodeURIComponent(sub)}`}
                        className="rounded-full border border-white/80 bg-white/75 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:bg-white hover:text-neutral-900"
                      >
                        {sub}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to={`/shop?category=${encodeURIComponent(category.name)}`}
                className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-neutral-900"
              >
                Explore {category.name}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
