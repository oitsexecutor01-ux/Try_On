import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  MapPin,
  CreditCard,
  ArrowRight,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import { fetchOrderByIdApi } from '../../services/api';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOrder = async () => {
      setLoading(true);
      try {
        const res = await fetchOrderByIdApi(id);
        setOrder(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load order confirmation.');
      } finally {
        setLoading(false);
      }
    };
    loadOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-80 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading order confirmation...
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
          to="/shop"
          className="mt-5 inline-flex rounded-full bg-neutral-900 px-6 py-2.5 text-xs font-semibold text-white"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const addr = order.shippingAddress;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-xs">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Order Confirmed
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-neutral-900">
            Thank you for your order!
          </h1>
          <p className="mt-2 text-sm text-neutral-500">
            Order Number:{' '}
            <span className="font-mono font-semibold text-neutral-900">{order.orderNumber}</span>
          </p>
        </div>

        {/* Summary Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <MapPin className="h-3.5 w-3.5" />
              Delivery Address
            </h2>
            <p className="mt-2.5 text-sm font-semibold text-neutral-900">{addr.fullName}</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600">
              {[addr.houseNumber, addr.street].filter(Boolean).join(', ') || addr.addressLine1}
              {addr.landmark ? ` (Near ${addr.landmark})` : ''}
              <br />
              {addr.city}
              {addr.district ? `, ${addr.district}` : ''}, {addr.state} – {addr.pincode}
            </p>
            <p className="mt-1.5 text-xs font-medium text-neutral-700">Mobile: {addr.phone}</p>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <CreditCard className="h-3.5 w-3.5" />
              Payment &amp; Status
            </h2>
            <div className="mt-2.5 space-y-1.5 text-xs text-neutral-600">
              <p>
                Method: <strong className="text-neutral-900">{order.paymentMethod}</strong>
              </p>
              <p>
                Payment Status:{' '}
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    order.paymentStatus === 'PAID'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.paymentStatus}
                </span>
              </p>
              <p>
                Order Status: <strong className="text-neutral-900">{order.orderStatus}</strong>
              </p>
              {order.razorpayPaymentId && (
                <p className="font-mono text-[11px] text-neutral-500">
                  Payment ID: {order.razorpayPaymentId}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Purchased Items */}
        <div className="mt-6 rounded-2xl border border-neutral-200 p-5">
          <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <Package className="h-3.5 w-3.5" />
            Purchased Items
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

          <div className="mt-4 space-y-1.5 border-t border-neutral-200 pt-4 text-xs text-neutral-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>${order.subtotal.toFixed(2)}</span>
            </div>
            {order.couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Coupon ({order.couponCode})</span>
                <span>-${order.couponDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Charges</span>
              <span>{order.deliveryCharges === 0 ? 'Free' : `$${order.deliveryCharges.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between pt-1.5 text-base font-bold text-neutral-900">
              <span>Total Amount</span>
              <span>${order.finalTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={`/orders/${order._id}`}
            className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-xs font-semibold text-white transition hover:bg-neutral-800"
          >
            Track Order
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center rounded-full border border-neutral-200 px-6 py-3 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
