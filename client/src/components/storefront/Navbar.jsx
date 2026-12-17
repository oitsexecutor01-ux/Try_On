import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, ShieldCheck, Search, Heart, LogOut, Scale } from 'lucide-react';
import { fetchProducts } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useCompare } from '../../context/CompareContext';
import NotificationBell from './NotificationBell';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/categories', label: 'Categories' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);

  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems } = useCart();
  const { wishlistCount } = useWishlist();
  const { compareCount } = useCompare();
  const { user, isAuthenticated, logout } = useAuth();

  // Sync header search input with URL ?search= when navigating
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlSearch = params.get('search') || '';
    setSearchTerm(urlSearch);
  }, [location.search]);

  // Fetch dynamic categories for category navigation bar
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetchProducts({ status: 'active', limit: 1 });
        setCategories(res.categoryCounts || []);
      } catch {
        setCategories([]);
      }
    };
    loadCategories();
  }, []);

  // Debounced live search when already on /shop
  useEffect(() => {
    if (location.pathname !== '/shop') return;

    const timer = setTimeout(() => {
      const params = new URLSearchParams(location.search);
      const current = params.get('search') || '';
      if (searchTerm.trim() === current) return;

      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      } else {
        params.delete('search');
      }
      params.delete('page');
      navigate(`/shop?${params.toString()}`, { replace: true });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm, location.pathname, location.search, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    const params = new URLSearchParams(location.pathname === '/shop' ? location.search : '');
    if (trimmed) {
      params.set('search', trimmed);
    } else {
      params.delete('search');
    }
    params.delete('page');
    setMobileOpen(false);
    navigate(`/shop${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const linkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors duration-200 ${
      isActive ? 'text-neutral-900' : 'text-neutral-500 hover:text-neutral-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-xs font-bold tracking-wider text-white">
            TR
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-neutral-900">
            TRYON
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === '/'} className={linkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Search Bar */}
        <form onSubmit={handleSearchSubmit} className="hidden max-w-sm flex-1 lg:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products, brand, SKU..."
              aria-label="Search products"
              className="h-9 w-full rounded-full border border-neutral-200 bg-neutral-50 pl-10 pr-8 text-xs text-neutral-800 placeholder:text-neutral-400 transition focus:border-neutral-900 focus:bg-white focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-neutral-400 hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/admin"
            className="hidden items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 sm:inline-flex"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-neutral-600" />
            Admin
          </Link>

          <Link
            to="/account"
            aria-label="My Account"
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <User className="h-5 w-5" />
          </Link>

          <NotificationBell />

          <Link
            to="/compare"
            aria-label="Compare Products"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Scale className="h-5 w-5" />
            {compareCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-900 px-1 text-[10px] font-semibold text-white">
                {compareCount}
              </span>
            )}
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-900 px-1 text-[10px] font-semibold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <ShoppingBag className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-900 px-1 text-[10px] font-semibold text-white">
                {totalItems}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="hidden items-center gap-2 md:flex">
              <span className="text-xs font-medium text-neutral-700">{user.name}</span>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden rounded-full bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800 md:inline-flex"
            >
              Sign In
            </Link>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-700 transition hover:bg-neutral-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Dynamic Category Navigation Strip */}
      {categories.length > 0 && (
        <div className="hidden border-t border-neutral-100 bg-neutral-50/70 md:block">
          <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
            <Link
              to="/shop"
              className="shrink-0 text-xs font-semibold text-neutral-700 transition hover:text-neutral-900"
            >
              All Products
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.name}
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
              >
                <span>{cat.name}</span>
                <span className="rounded-full bg-neutral-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">
                  {cat.count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-neutral-200 bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products, brand, SKU..."
                className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-9 pr-4 text-sm focus:border-neutral-900 focus:bg-white focus:outline-none"
              />
            </div>
          </form>

          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-neutral-100 text-neutral-900' : 'text-neutral-600'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}

            {categories.length > 0 && (
              <div className="mt-1 border-t border-neutral-100 pt-2">
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Categories
                </p>
                <div className="flex flex-wrap gap-1.5 px-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.name}
                      to={`/shop?category=${encodeURIComponent(cat.name)}`}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-medium text-neutral-700"
                    >
                      {cat.name} ({cat.count})
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="my-1 border-t border-neutral-100" />
            <Link
              to="/auth"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Login / Register
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Dashboard
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
