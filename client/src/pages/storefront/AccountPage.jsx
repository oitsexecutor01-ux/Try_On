import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, MapPin, Lock, Plus, LogOut, ShoppingBag, Heart, Loader2, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';
import {
  addAddressApi,
  deleteAddressApi,
  fetchAddressesApi,
  fetchMyOrdersApi,
  setDefaultAddressApi,
  updateAddressApi,
} from '../../services/api';
import UserProfile from '../../components/account/UserProfile';
import ChangePasswordForm from '../../components/account/ChangePasswordForm';
import AddressCard from '../../components/account/AddressCard';
import AddressForm from '../../components/account/AddressForm';

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const { wishlistCount } = useWishlist();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'orders' | 'addresses' | 'security'
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    const loadAccountData = async () => {
      setLoadingAddresses(true);
      try {
        const [addrRes, ordRes] = await Promise.all([
          fetchAddressesApi(),
          fetchMyOrdersApi().catch(() => ({ data: [] })),
        ]);
        const list = addrRes.data || [];
        setAddresses(list);
        setOrders(ordRes.data || []);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
      } catch {
        setAddresses([]);
      } finally {
        setLoadingAddresses(false);
      }
    };
    loadAccountData();
  }, []);

  const handleSaveAddress = async (payload) => {
    setSavingAddress(true);
    try {
      const res = editingAddress
        ? await updateAddressApi(editingAddress._id, payload)
        : await addAddressApi(payload);
      setAddresses(res.data || []);
      setShowAddressForm(false);
      setEditingAddress(null);
      showToast(editingAddress ? 'Address updated.' : 'Address added.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Delete this delivery address?')) return;
    try {
      const res = await deleteAddressApi(id);
      setAddresses(res.data || []);
      showToast('Address removed.', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete address.', 'error');
    }
  };

  const handleSetDefault = async (id) => {
    try {
      const res = await setDefaultAddressApi(id);
      setAddresses(res.data || []);
      setSelectedAddressId(id);
      showToast('Default delivery address updated.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to set default address.', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            My Account
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold tracking-tight text-neutral-900">
            Welcome, {user?.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Cart ({totalItems})
          </Link>
          <Link
            to="/wishlist"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
          >
            <Heart className="h-3.5 w-3.5" />
            Wishlist ({wishlistCount})
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs + Content */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-2 overflow-x-auto lg:flex-col">
            {[
              { id: 'profile', label: 'Profile', icon: User },
              { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
              { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
              { id: 'security', label: 'Password & Security', icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-neutral-900 text-white'
                      : 'border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="lg:col-span-9">
          {activeTab === 'profile' && <UserProfile />}

          {activeTab === 'orders' && (
            <div className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-neutral-900">My Orders</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-neutral-500">You haven&apos;t placed any orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {orders.map((ord) => (
                    <Link
                      key={ord._id}
                      to={`/orders/${ord._id}`}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 p-4 transition hover:border-neutral-400"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-neutral-900">
                          {ord.orderNumber}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {ord.items.length} item(s) • {ord.paymentMethod} ({ord.paymentStatus})
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-neutral-900">
                          ${ord.finalTotal.toFixed(2)}
                        </p>
                        <span className="inline-flex rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700">
                          {ord.orderStatus}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'security' && <ChangePasswordForm />}

          {activeTab === 'addresses' && (
            <div className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-neutral-900">
                    Delivery Addresses
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    Manage multiple delivery addresses and choose your default address.
                  </p>
                </div>

                {!showAddressForm && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddress(null);
                      setShowAddressForm(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Address
                  </button>
                )}
              </div>

              {showAddressForm && (
                <AddressForm
                  initialData={editingAddress}
                  submitting={savingAddress}
                  onSubmit={handleSaveAddress}
                  onCancel={() => {
                    setShowAddressForm(false);
                    setEditingAddress(null);
                  }}
                />
              )}

              {loadingAddresses ? (
                <div className="flex h-36 items-center justify-center gap-2 text-sm text-neutral-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading addresses...
                </div>
              ) : addresses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-neutral-200 px-6 py-12 text-center text-sm text-neutral-500">
                  No saved addresses yet. Add a delivery address to get started.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {addresses.map((address) => (
                    <AddressCard
                      key={address._id}
                      address={address}
                      selected={selectedAddressId === address._id}
                      onSelect={(id) => setSelectedAddressId(id)}
                      onEdit={(addr) => {
                        setEditingAddress(addr);
                        setShowAddressForm(true);
                      }}
                      onDelete={handleDeleteAddress}
                      onSetDefault={handleSetDefault}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
