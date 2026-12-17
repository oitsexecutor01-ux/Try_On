import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  MapPin,
  Download,
  XCircle,
  RotateCcw,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import {
  cancelOrderApi,
  downloadOrderInvoiceApi,
  fetchOrderByIdApi,
  requestOrderReturnApi,
} from '../../services/api';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';
import { useToast } from '../../context/ToastContext';

const TIMELINE_STEPS = [
  { key: 'PENDING', label: 'Order Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

export default function OrderTrackingPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    const loadOrder = async () => {
      setLoading(true);
      try {
        const res = await fetchOrderByIdApi(id);
        setOrder(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load order tracking details.');
      } finally {
        setLoading(false);
      }
    };
    loadOrder();
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setActionBusy(true);
    try {
      const res = await cancelOrderApi(order._id);
      setOrder(res.data);
      showToast('Order cancelled.', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to cancel order.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestReturn = async () => {
    const reason = window.prompt('Reason for return request:');
    if (reason === null) return;
    setActionBusy(true);
    try {
      const res = await requestOrderReturnApi(order._id, reason);
      setOrder(res.data);
      showToast('Return request submitted.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to request return.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading order tracking...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />
        <p className="mt-3 text-base font-semibold text-neutral-900">
          {error || 'Order not found'}
        </p>
        <Link
          to="/account"
          className="mt-5 inline-flex rounded-full bg-neutral-900 px-6 py-2.5 text-xs font-semibold text-white"
        >
          Back to My Account
        </Link>
      </div>
    );
  }

  const currentStepIndex = TIMELINE_STEPS.findIndex((s) => s.key === order.orderStatus);
  const isCancelled = order.orderStatus === 'CANCELLED';
  const addr = order.shippingAddress || {};

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/account"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to My Account
      </Link>

      {/* Header */}
      <div className="mt-3 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Order Tracking
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
            {order.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Placed on {new Date(order.createdAt).toLocaleDateString()} • Expected Delivery:{' '}
            <span className="font-semibold text-neutral-800">
              {order.expectedDeliveryDate
                ? new Date(order.expectedDeliveryDate).toLocaleDateString()
                : '5 business days'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadOrderInvoiceApi(order._id, order.orderNumber, false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-400"
          >
            <Download className="h-3.5 w-3.5" />
            Download Invoice (PDF)
          </button>

          {['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.orderStatus) && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel Order
            </button>
          )}

          {order.orderStatus === 'DELIVERED' &&
            (!order.returnRequest?.status || order.returnRequest.status === 'NONE') && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={handleRequestReturn}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Request Return
              </button>
            )}
        </div>
      </div>

      {/* Visual Tracking Timeline */}
      <section className="mt-8 rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-900">Shipment Progress</h2>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isCancelled
                ? 'bg-red-50 text-red-700'
                : order.orderStatus === 'DELIVERED'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-neutral-100 text-neutral-800'
            }`}
          >
            {order.orderStatus.replace(/_/g, ' ')}
          </span>
        </div>

        {isCancelled ? (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
            <XCircle className="h-5 w-5 shrink-0" />
            <span>This order has been cancelled. Any eligible refund has been initiated.</span>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-6">
            {TIMELINE_STEPS.map((step, idx) => {
              const completed = currentStepIndex >= idx;
              const isCurrent = currentStepIndex === idx;
              return (
                <div key={step.key} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                      completed
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-neutral-200 bg-white text-neutral-400'
                    } ${isCurrent ? 'ring-4 ring-emerald-100' : ''}`}
                  >
                    {completed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : idx === 3 || idx === 4 ? (
                      <Truck className="h-4 w-4" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                  </div>
                  <p
                    className={`mt-2 text-[11px] font-semibold ${
                      completed ? 'text-neutral-900' : 'text-neutral-400'
                    }`}
                  >
                    {step.label}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {order.returnRequest?.status && order.returnRequest.status !== 'NONE' && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Return Request Status: <strong>{order.returnRequest.status}</strong> —{' '}
            {order.returnRequest.reason}
          </div>
        )}
      </section>

      {/* Details Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Ordered Products */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
            <Package className="h-4 w-4" />
            Ordered Products
          </h2>

          <div className="mt-4 divide-y divide-neutral-100">
            {order.items.map((item, idx) => {
              const thumb = optimizeCloudinaryUrl(item.image, { width: 160 });
              return (
                <div key={idx} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-stone-100 p-1.5">
                      {thumb ? (
                        <img src={thumb} alt={item.name} className="h-full w-full object-contain" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-neutral-300" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">{item.name}</p>
                      <p className="text-xs text-neutral-500">
                        Qty: {item.quantity} × ${item.unitPrice.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-neutral-900">
                    ${item.subtotal.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Address & Payment */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <MapPin className="h-3.5 w-3.5" />
              Delivery Address
            </h3>
            <p className="mt-2.5 text-sm font-semibold text-neutral-900">{addr.fullName}</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              {[addr.houseNumber, addr.street].filter(Boolean).join(', ') || addr.addressLine1}
              <br />
              {addr.city}, {addr.state} – {addr.pincode}
            </p>
            <p className="mt-1.5 text-xs font-medium text-neutral-700">Mobile: {addr.phone}</p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5 text-xs">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Payment Summary
            </h3>
            <div className="mt-3 space-y-1.5 text-neutral-600">
              <div className="flex justify-between">
                <span>Payment Method</span>
                <span className="font-semibold text-neutral-900">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Status</span>
                <span className="font-semibold text-neutral-900">{order.paymentStatus}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-100 pt-2 text-sm font-bold text-neutral-900">
                <span>Total Paid / Payable</span>
                <span>${order.finalTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
