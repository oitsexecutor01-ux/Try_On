import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  downloadOrderInvoiceApi,
  fetchAdminOrdersApi,
  handleAdminReturnApi,
  updateAdminOrderStatusApi,
} from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export default function AdminOrdersPage() {
  const { showToast } = useToast();

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminOrdersApi({
        search,
        orderStatus,
        paymentStatus,
        startDate,
        endDate,
        page,
        limit: 12,
      });
      setOrders(res.data || []);
      setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [search, orderStatus, paymentStatus, startDate, endDate, page]);

  useEffect(() => {
    const timer = setTimeout(loadOrders, 250);
    return () => clearTimeout(timer);
  }, [loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await updateAdminOrderStatusApi(orderId, { orderStatus: nextStatus });
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, ...res.data } : o))
      );
      if (selectedOrder?._id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, ...res.data }));
      }
      showToast(`Order status updated to ${nextStatus}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update status.', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  const handleReturnDecision = async (orderId, decision) => {
    setUpdatingId(orderId);
    try {
      const res = await handleAdminReturnApi(orderId, decision);
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, ...res.data } : o))
      );
      if (selectedOrder?._id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, ...res.data }));
      }
      showToast(`Return request marked ${decision}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update return request.', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900">
          Orders
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Track, fulfill, manage cancellations/returns, and download GST invoices.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-200 bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Order ID, customer, phone..."
            className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-10 pr-4 text-sm focus:border-neutral-900 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={orderStatus}
            onChange={(e) => {
              setOrderStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700"
          >
            <option value="ALL">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-700"
          >
            <option value="ALL">All Payments</option>
            <option value="PENDING">PENDING</option>
            <option value="PAID">PAID</option>
            <option value="FAILED">FAILED</option>
            <option value="REFUNDED">REFUNDED</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            aria-label="Start date"
            className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-xs text-neutral-700"
          />
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            aria-label="End date"
            className="h-10 w-full rounded-xl border border-neutral-200 px-3 text-xs text-neutral-700"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {loading ? (
          <div className="flex h-60 items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center text-sm text-neutral-500">No orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Order Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-neutral-900">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-semibold text-neutral-900">
                        {ord.user?.name || ord.shippingAddress?.fullName}
                      </p>
                      <p className="text-neutral-400">
                        {ord.user?.email || ord.shippingAddress?.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-neutral-500">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-neutral-900">
                      ${Number(ord.finalTotal).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-medium text-neutral-700">{ord.paymentMethod}</span>
                      <span
                        className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          ord.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ord.paymentStatus === 'FAILED'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        disabled={updatingId === ord._id}
                        value={ord.orderStatus}
                        onChange={(e) => handleStatusChange(ord._id, e.target.value)}
                        className="h-8 rounded-lg border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-800"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          title="View order details"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:border-neutral-900 hover:text-neutral-900"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOrderInvoiceApi(ord._id, ord.orderNumber, true)}
                          title="Download GST Invoice"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:border-neutral-900 hover:text-neutral-900"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-200 px-5 py-3.5 text-xs text-neutral-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} orders)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-3 py-1.5 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-neutral-900">
                  Order {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-neutral-500">
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-neutral-200 p-3.5">
                <p className="font-semibold text-neutral-900">Customer &amp; Delivery</p>
                <p className="mt-1 text-neutral-600">{selectedOrder.shippingAddress?.fullName}</p>
                <p className="text-neutral-600">
                  {selectedOrder.shippingAddress?.addressLine1},{' '}
                  {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.state} –{' '}
                  {selectedOrder.shippingAddress?.pincode}
                </p>
                <p className="mt-1 text-neutral-600">
                  Phone: {selectedOrder.shippingAddress?.phone}
                </p>
              </div>

              <div className="rounded-xl border border-neutral-200 p-3.5">
                <p className="font-semibold text-neutral-900">Payment Details</p>
                <p className="mt-1 text-neutral-600">Method: {selectedOrder.paymentMethod}</p>
                <p className="text-neutral-600">Status: {selectedOrder.paymentStatus}</p>
                {selectedOrder.razorpayPaymentId && (
                  <p className="font-mono text-[11px] text-neutral-500">
                    RZP Pay ID: {selectedOrder.razorpayPaymentId}
                  </p>
                )}
                <p className="mt-1 font-bold text-neutral-900">
                  Total: ${Number(selectedOrder.finalTotal).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-neutral-200 p-3.5">
              <p className="text-xs font-semibold text-neutral-900">Purchased Items</p>
              <div className="mt-2 divide-y divide-neutral-100 text-xs">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between py-2">
                    <span>
                      {item.name} ({item.sku}) × {item.quantity}
                    </span>
                    <span className="font-semibold">${item.subtotal.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {selectedOrder.returnRequest?.status === 'REQUESTED' && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs">
                <p className="font-semibold text-amber-900">Return Request Pending</p>
                <p className="mt-1 text-amber-800">{selectedOrder.returnRequest.reason}</p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleReturnDecision(selectedOrder._id, 'APPROVED')}
                    className="rounded-full bg-neutral-900 px-3 py-1.5 font-semibold text-white"
                  >
                    Approve Return
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReturnDecision(selectedOrder._id, 'COMPLETED')}
                    className="rounded-full bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                  >
                    Complete &amp; Restock
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReturnDecision(selectedOrder._id, 'REJECTED')}
                    className="rounded-full border border-red-200 bg-white px-3 py-1.5 font-semibold text-red-600"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
