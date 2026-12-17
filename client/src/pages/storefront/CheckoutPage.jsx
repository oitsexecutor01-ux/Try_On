import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  CreditCard,
  Banknote,
  Tag,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Image as ImageIcon,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  addAddressApi,
  checkoutOrderApi,
  createPaymentOrderApi,
  fetchAddressesApi,
  recordPaymentFailureApi,
  validateCouponApi,
  verifyPaymentApi,
} from '../../services/api';
import { optimizeCloudinaryUrl } from '../../utils/imageUrl';
import AddressCard from '../../components/account/AddressCard';
import AddressForm from '../../components/account/AddressForm';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, discount, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY'); // 'RAZORPAY' | 'COD'
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState({ code: '', discount: 0 });
  const [couponError, setCouponError] = useState('');

  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const createIdempotencyKey = () =>
    `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const prevCheckoutSigRef = useRef('');

  const checkoutSig = `${selectedAddressId}|${paymentMethod}|${appliedCoupon.code}`;
  if (prevCheckoutSigRef.current && prevCheckoutSigRef.current !== checkoutSig) {
    idempotencyKeyRef.current = createIdempotencyKey();
  }
  prevCheckoutSigRef.current = checkoutSig;

  useEffect(() => {
    const loadAddresses = async () => {
      setLoadingAddresses(true);
      try {
        const res = await fetchAddressesApi();
        const list = res.data || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
      } catch {
        setAddresses([]);
      } finally {
        setLoadingAddresses(false);
      }
    };
    loadAddresses();
  }, []);

  const handleSaveNewAddress = async (payload) => {
    setSavingAddress(true);
    try {
      const res = await addAddressApi(payload);
      const list = res.data || [];
      setAddresses(list);
      const newest = list[list.length - 1];
      if (newest) setSelectedAddressId(newest._id);
      setShowAddAddress(false);
      showToast('Delivery address saved.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    if (!couponInput.trim()) return;

    try {
      const res = await validateCouponApi(couponInput.trim());
      setAppliedCoupon({
        code: res.data.couponCode,
        discount: res.data.couponDiscount,
      });
      showToast(`Coupon ${res.data.couponCode} applied!`);
    } catch (err) {
      setAppliedCoupon({ code: '', discount: 0 });
      setCouponError(err.response?.data?.message || 'Invalid coupon code.');
    }
  };

  const discountedSubtotal = Math.max(0, subtotal - appliedCoupon.discount);
  const deliveryCharges = discountedSubtotal >= 200 || discountedSubtotal === 0 ? 0 : 15;
  const finalTotal = Number((discountedSubtotal + deliveryCharges).toFixed(2));

  const handlePlaceOrder = async () => {
    setError('');

    if (!selectedAddressId) {
      setError('Please select or add a delivery address.');
      return;
    }

    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    setPlacingOrder(true);
    try {
      const checkoutRes = await checkoutOrderApi({
        addressId: selectedAddressId,
        paymentMethod,
        couponCode: appliedCoupon.code,
        idempotencyKey: idempotencyKeyRef.current,
      });

      const order = checkoutRes.data;

      if (paymentMethod === 'COD') {
        await refreshCart();
        showToast('Order placed successfully with Cash on Delivery!');
        navigate(`/order-success/${order._id}`, { replace: true });
        return;
      }

      // RAZORPAY flow
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded) {
        setError('Unable to load Razorpay Checkout SDK. Check your internet connection.');
        setPlacingOrder(false);
        return;
      }

      const paymentRes = await createPaymentOrderApi(order._id);
      const paymentData = paymentRes.data;

      const options = {
        key: paymentData.keyId,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: 'TRYON Studio',
        description: `Order ${paymentData.orderNumber}`,
        order_id: paymentData.razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#171717' },
        handler: async (response) => {
          try {
            await verifyPaymentApi({
              orderId: order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            await refreshCart();
            showToast('Payment verified! Order confirmed.');
            navigate(`/order-success/${order._id}`, { replace: true });
          } catch (verifyErr) {
            setError(
              verifyErr.response?.data?.message || 'Payment verification failed on server.'
            );
            setPlacingOrder(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await recordPaymentFailureApi(order._id, 'Payment cancelled by customer').catch(
              () => {}
            );
            idempotencyKeyRef.current = createIdempotencyKey();
            setError('Payment was cancelled. You can retry or switch to Cash on Delivery.');
            setPlacingOrder(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (resp) => {
        await recordPaymentFailureApi(
          order._id,
          resp?.error?.description || 'Payment failed'
        ).catch(() => {});
        idempotencyKeyRef.current = createIdempotencyKey();
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setPlacingOrder(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to place order. Please try again.');
      setPlacingOrder(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-neutral-900">Your cart is empty</p>
        <p className="mt-1 text-sm text-neutral-500">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-2.5 text-xs font-semibold text-white"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Cart
      </Link>

      <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-neutral-900">
        Checkout
      </h1>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Address + Payment Method */}
        <div className="space-y-6 lg:col-span-7">
          {/* Delivery Address */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-neutral-900">
                <MapPin className="h-4 w-4" />
                1. Select Delivery Address
              </h2>

              {!showAddAddress && (
                <button
                  type="button"
                  onClick={() => setShowAddAddress(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-neutral-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Address
                </button>
              )}
            </div>

            {showAddAddress && (
              <div className="mt-4">
                <AddressForm
                  submitting={savingAddress}
                  onSubmit={handleSaveNewAddress}
                  onCancel={() => setShowAddAddress(false)}
                />
              </div>
            )}

            {loadingAddresses ? (
              <div className="flex h-28 items-center justify-center gap-2 text-xs text-neutral-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading saved addresses...
              </div>
            ) : addresses.length === 0 && !showAddAddress ? (
              <p className="mt-4 text-xs text-neutral-500">
                No saved addresses found. Click &ldquo;Add New Address&rdquo; above.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <AddressCard
                    key={addr._id}
                    address={addr}
                    selected={selectedAddressId === addr._id}
                    onSelect={(id) => setSelectedAddressId(id)}
                    onEdit={() => {}}
                    onDelete={() => {}}
                    onSetDefault={() => {}}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="text-base font-semibold text-neutral-900">2. Payment Method</h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Choose online payment (UPI, Cards, NetBanking) or Cash on Delivery.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('RAZORPAY')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'RAZORPAY'
                    ? 'border-neutral-900 bg-neutral-50 ring-1 ring-neutral-900'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-neutral-800" />
                <div>
                  <p className="text-sm font-semibold text-neutral-900">Razorpay Online</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    UPI, Debit/Credit Card, NetBanking
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'COD'
                    ? 'border-neutral-900 bg-neutral-50 ring-1 ring-neutral-900'
                    : 'border-neutral-200 hover:border-neutral-300'
                }`}
              >
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-neutral-800" />
                <div>
                  <p className="text-sm font-semibold text-neutral-900">Cash on Delivery</p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Pay when your appliance arrives (up to $5,000)
                  </p>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-28 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6">
            <h2 className="font-display text-lg font-bold text-neutral-900">Order Summary</h2>

            {/* Cart Items Preview */}
            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto border-b border-neutral-200 pb-4">
              {items.map((item) => {
                const p = item.product;
                const thumb = optimizeCloudinaryUrl(
                  p.mainImage || p.images?.[0]?.url,
                  { width: 160 }
                );
                return (
                  <div key={p._id} className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-stone-100 p-1">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={p.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-neutral-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-neutral-900">{p.name}</p>
                      <p className="text-[11px] text-neutral-500">
                        Qty: {item.quantity} × ${item.price.toFixed(2)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-neutral-900">
                      ${item.subtotal.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Coupon Code */}
            <form onSubmit={handleApplyCoupon} className="mt-4 border-b border-neutral-200 pb-4">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-neutral-700">
                <Tag className="h-3.5 w-3.5" />
                Coupon Code (Try: TRYON10)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter code"
                  className="h-9 flex-1 rounded-xl border border-neutral-200 bg-white px-3 text-xs uppercase focus:border-neutral-900 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-neutral-900 bg-white px-4 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-900 hover:text-white"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="mt-1 text-[11px] text-red-600">{couponError}</p>}
              {appliedCoupon.code && (
                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                  {appliedCoupon.code} applied (-${appliedCoupon.discount.toFixed(2)})
                </p>
              )}
            </form>

            {/* Totals */}
            <div className="mt-4 space-y-2.5 border-b border-neutral-200 pb-4 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="font-medium text-neutral-900">${subtotal.toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Product Savings</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}
              {appliedCoupon.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-${appliedCoupon.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Delivery Charges</span>
                <span className={deliveryCharges === 0 ? 'font-medium text-emerald-700' : ''}>
                  {deliveryCharges === 0 ? 'Free' : `$${deliveryCharges.toFixed(2)}`}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-between text-base font-bold text-neutral-900">
              <span>Final Payable</span>
              <span>${finalTotal.toFixed(2)}</span>
            </div>

            <button
              type="button"
              disabled={placingOrder}
              onClick={handlePlaceOrder}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-neutral-900 py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {placingOrder ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : paymentMethod === 'COD' ? (
                `Place COD Order — $${finalTotal.toFixed(2)}`
              ) : (
                `Pay with Razorpay — $${finalTotal.toFixed(2)}`
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-neutral-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              All prices &amp; stock verified securely on server
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
