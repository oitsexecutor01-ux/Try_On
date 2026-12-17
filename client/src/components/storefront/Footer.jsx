import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-neutral-50/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-xs font-bold text-white">
                TR
              </span>
              <span className="font-display text-base font-bold tracking-tight text-neutral-900">
                TRYON
              </span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-neutral-500">
              Curated modern essentials crafted with enduring materials and clean architectural silhouettes.
            </p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Storefront
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-500">
              <li>
                <Link to="/shop" className="transition hover:text-neutral-900">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/categories" className="transition hover:text-neutral-900">
                  Categories
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-neutral-900">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-neutral-500">
              <li>
                <Link to="/account" className="transition hover:text-neutral-900">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/auth" className="transition hover:text-neutral-900">
                  Login / Register
                </Link>
              </li>
              <li>
                <Link to="/admin" className="transition hover:text-neutral-900">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Studio Note */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900">
              Client Care
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-neutral-500">
              Complimentary express shipping on orders over $200. Easy 30-day returns.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-neutral-200 pt-6 text-xs text-neutral-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} TRYON Studio. All rights reserved.</p>
          <div className="flex gap-6">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
