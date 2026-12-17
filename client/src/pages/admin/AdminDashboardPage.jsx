import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { fetchAdminAnalyticsApi } from '../../services/api';

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetchAdminAnalyticsApi();
        setAnalytics(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard analytics.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex h-72 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading real-time analytics...
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Analytics unavailable.'}
      </div>
    );
  }

  const {
    summary,
    lowStockProducts,
    bestSellingProducts,
    monthlySales,
    categorySales,
    orderStatusDistribution,
  } = analytics;

  const maxMonthlyRev = Math.max(1, ...monthlySales.map((m) => m.revenue));
  const maxCatRev = Math.max(1, ...categorySales.map((c) => c.revenue));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900">
          Store Analytics
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Live revenue, order metrics, inventory alerts, and sales trends from MongoDB.
        </p>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Revenue',
            value: `$${summary.totalRevenue.toLocaleString()}`,
            icon: IndianRupee,
          },
          { label: 'Total Orders', value: summary.totalOrders, icon: ShoppingCart },
          { label: 'Total Customers', value: summary.totalCustomers, icon: Users },
          { label: 'Total Products', value: summary.totalProducts, icon: Package },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-2xl border border-neutral-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  {kpi.label}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="font-display mt-3 text-2xl font-bold text-neutral-900">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Order Breakdown Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-neutral-500">Pending / Processing</p>
            <p className="text-lg font-bold text-neutral-900">{summary.pendingOrders}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-neutral-500">Delivered Orders</p>
            <p className="text-lg font-bold text-neutral-900">{summary.deliveredOrders}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <XCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-neutral-500">Cancelled Orders</p>
            <p className="text-lg font-bold text-neutral-900">{summary.cancelledOrders}</p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Sales & Revenue Trends */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
              <TrendingUp className="h-4 w-4" />
              Monthly Sales &amp; Revenue Trends
            </h2>
          </div>

          {monthlySales.length === 0 ? (
            <p className="mt-8 text-center text-xs text-neutral-400">
              No sales data recorded yet.
            </p>
          ) : (
            <div className="mt-6 flex h-52 items-end gap-3">
              {monthlySales.map((m) => {
                const heightPct = Math.max(8, Math.round((m.revenue / maxMonthlyRev) * 100));
                return (
                  <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-semibold text-neutral-700">
                      ${m.revenue}
                    </span>
                    <div className="flex h-36 w-full items-end rounded-xl bg-neutral-100 p-1">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className="w-full rounded-lg bg-neutral-900 transition-all"
                        title={`${m.month}: $${m.revenue} (${m.orders} orders)`}
                      />
                    </div>
                    <span className="text-[11px] text-neutral-500">{m.month}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Category-wise Sales & Status Distribution */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-neutral-900">Category-wise Sales</h2>
            {categorySales.length === 0 ? (
              <p className="mt-4 text-xs text-neutral-400">No category sales yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {categorySales.map((cat) => (
                  <div key={cat.category}>
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-neutral-700">{cat.category}</span>
                      <span className="font-semibold text-neutral-900">
                        ${cat.revenue} ({cat.units} units)
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        style={{ width: `${Math.round((cat.revenue / maxCatRev) * 100)}%` }}
                        className="h-full rounded-full bg-neutral-900"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-neutral-900">Order Status Distribution</h2>
            {orderStatusDistribution.length === 0 ? (
              <p className="mt-4 text-xs text-neutral-400">No orders yet.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {orderStatusDistribution.map((s) => (
                  <span
                    key={s.status}
                    className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700"
                  >
                    {s.status}: <strong>{s.count}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Best Selling & Low Stock */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-neutral-900">Best-Selling Products</h2>
          {bestSellingProducts.length === 0 ? (
            <p className="mt-4 text-xs text-neutral-400">No product sales recorded yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-neutral-100">
              {bestSellingProducts.map((item) => (
                <div key={item._id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-neutral-900">{item.name}</p>
                    <p className="font-mono text-[11px] text-neutral-400">{item.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-neutral-900">{item.unitsSold} sold</p>
                    <p className="text-neutral-500">${item.revenue.toFixed(2)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Low-Stock Products (&le; 5 units)
          </h2>
          {lowStockProducts.length === 0 ? (
            <p className="mt-4 text-xs text-neutral-400">All active products are well stocked.</p>
          ) : (
            <div className="mt-4 divide-y divide-neutral-100">
              {lowStockProducts.map((p) => (
                <div key={p._id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <Link
                      to={`/admin/products/${p._id}/edit`}
                      className="font-semibold text-neutral-900 hover:underline"
                    >
                      {p.name}
                    </Link>
                    <p className="text-[11px] text-neutral-400">
                      {p.sku} • {p.category}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.stock <= 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {p.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
