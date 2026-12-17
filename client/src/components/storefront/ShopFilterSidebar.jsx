import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';

export default function ShopFilterSidebar({
  appliedFilters,
  categoryCounts = [],
  brands = [],
  onApply,
  onClear,
}) {
  const [draft, setDraft] = useState(appliedFilters);

  useEffect(() => {
    setDraft(appliedFilters);
  }, [appliedFilters]);

  const selectedCategoryObj = categoryCounts.find(
    (c) => c.name.toLowerCase() === (draft.category || '').toLowerCase()
  );

  const toggleBrand = (brandName) => {
    const current = draft.brand ? draft.brand.split(',').filter(Boolean) : [];
    const exists = current.includes(brandName);
    const next = exists ? current.filter((b) => b !== brandName) : [...current, brandName];
    setDraft((prev) => ({ ...prev, brand: next.join(',') }));
  };

  const selectedBrands = new Set(draft.brand ? draft.brand.split(',').filter(Boolean) : []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-900">Filters</h2>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
        >
          <RotateCcw className="h-3 w-3" />
          Clear All
        </button>
      </div>

      {/* Category */}
      <div className="border-t border-neutral-200 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
          Category
        </h3>
        <div className="mt-3 space-y-1.5">
          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, category: '', subcategory: '' }))}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
              !draft.category
                ? 'bg-neutral-900 text-white'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <span>All Categories</span>
          </button>

          {categoryCounts.map((cat) => {
            const active = draft.category.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, category: cat.name, subcategory: '' }))
                }
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                  active
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <span>{cat.name}</span>
                <span
                  className={`text-[11px] ${active ? 'text-neutral-300' : 'text-neutral-400'}`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Subcategories for selected category */}
        {selectedCategoryObj && selectedCategoryObj.subcategories?.length > 0 && (
          <div className="mt-3 pl-2">
            <p className="mb-1.5 text-[11px] font-semibold text-neutral-400">Subcategory</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedCategoryObj.subcategories.map((sub) => {
                const active = draft.subcategory.toLowerCase() === sub.toLowerCase();
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, subcategory: active ? '' : sub }))
                    }
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'bg-neutral-900 text-white'
                        : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Brand */}
      {brands.length > 0 && (
        <div className="border-t border-neutral-200 pt-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
            Brand
          </h3>
          <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
            {brands.map((b) => (
              <label
                key={b.name}
                className="flex cursor-pointer items-center justify-between text-xs text-neutral-700"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedBrands.has(b.name)}
                    onChange={() => toggleBrand(b.name)}
                    className="h-3.5 w-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                  />
                  <span>{b.name}</span>
                </span>
                <span className="text-[11px] text-neutral-400">{b.count}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="border-t border-neutral-200 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
          Price Range ($)
        </h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={draft.minPrice}
            onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
            className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-xs focus:border-neutral-900 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={draft.maxPrice}
            onChange={(e) => setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className="h-9 w-full rounded-lg border border-neutral-200 px-2.5 text-xs focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-neutral-200 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
          Availability
        </h3>
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
          <input
            type="checkbox"
            checked={draft.inStock === 'true'}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, inStock: e.target.checked ? 'true' : '' }))
            }
            className="h-3.5 w-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
          />
          <span>In Stock Only</span>
        </label>
      </div>

      {/* Discount */}
      <div className="border-t border-neutral-200 pt-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700">
          Discount
        </h3>
        <div className="mt-3 space-y-1.5">
          {[
            { label: 'All Products', minDiscount: '', onSale: '' },
            { label: 'On Sale (Any %)', minDiscount: '', onSale: 'true' },
            { label: '10% Off or more', minDiscount: '10', onSale: '' },
            { label: '25% Off or more', minDiscount: '25', onSale: '' },
            { label: '50% Off or more', minDiscount: '50', onSale: '' },
          ].map((opt) => {
            const isSelected =
              draft.minDiscount === opt.minDiscount && draft.onSale === opt.onSale;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    minDiscount: opt.minDiscount,
                    onSale: opt.onSale,
                  }))
                }
                className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                  isSelected
                    ? 'bg-neutral-900 text-white'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Apply Button */}
      <div className="border-t border-neutral-200 pt-5">
        <button
          type="button"
          onClick={() => onApply(draft)}
          className="w-full rounded-full bg-neutral-900 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );
}
