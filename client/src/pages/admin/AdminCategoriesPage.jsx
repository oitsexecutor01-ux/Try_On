import { Plus } from 'lucide-react';
import { CATEGORIES } from '../../data/mockCatalog';

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900">
            Categories
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Organize storefront collections and product groupings.
          </p>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
        >
          <Plus className="h-4 w-4" />
          New Category
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((category) => (
          <div key={category.id} className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h2 className="font-display text-base font-bold text-neutral-900">{category.name}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
              {category.description}
            </p>
            <p className="mt-4 text-xs font-semibold text-neutral-700">
              {category.count} linked products
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
