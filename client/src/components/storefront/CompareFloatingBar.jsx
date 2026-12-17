import { Link, useLocation } from 'react-router-dom';
import { Scale, X, ArrowRight } from 'lucide-react';
import { useCompare } from '../../context/CompareContext';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';

export default function CompareFloatingBar() {
  const { compareItems, compareCount, removeFromCompare, clearCompare } = useCompare();
  const location = useLocation();

  if (compareCount === 0 || location.pathname === '/compare') {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-30 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 rounded-2xl border border-neutral-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 overflow-x-auto">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-neutral-900">
            <Scale className="h-4 w-4" />
            Compare ({compareCount}/4)
          </span>

          <div className="flex items-center gap-2">
            {compareItems.map((item) => {
              const thumb = optimizeCloudinaryUrl(
                item.mainImage || item.images?.[0]?.url,
                { width: 120 }
              );
              return (
                <div
                  key={item._id}
                  className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-stone-100 p-1"
                >
                  {thumb && (
                    <img
                      src={thumb}
                      alt={item.name}
                      className="h-full w-full object-contain"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeFromCompare(item._id)}
                    aria-label={`Remove ${item.name}`}
                    className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-neutral-900 text-white hover:bg-red-600"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
          >
            Clear
          </button>
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
          >
            Compare Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
