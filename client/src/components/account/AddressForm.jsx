import { useState } from 'react';
import { AlertCircle } from 'lucide-react';

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export default function AddressForm({ initialData, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState({
    fullName: initialData?.fullName || '',
    phone: initialData?.phone || '',
    houseNumber: initialData?.houseNumber || '',
    street: initialData?.street || initialData?.addressLine1 || '',
    city: initialData?.city || '',
    district: initialData?.district || '',
    state: initialData?.state || '',
    pincode: initialData?.pincode || '',
    landmark: initialData?.landmark || '',
    country: initialData?.country || 'India',
    addressType: initialData?.addressType || 'Home',
    isDefault: initialData?.isDefault || false,
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!INDIAN_PHONE_REGEX.test(form.phone.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!INDIAN_PINCODE_REGEX.test(form.pincode.trim())) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    try {
      await onSubmit({
        ...form,
        addressLine1: [form.houseNumber.trim(), form.street.trim()].filter(Boolean).join(', '),
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save address.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5">
      <h3 className="text-sm font-semibold text-neutral-900">
        {initialData ? 'Edit Address' : 'Add New Delivery Address'}
      </h3>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">Full Name *</label>
          <input
            type="text"
            name="fullName"
            required
            value={form.fullName}
            onChange={handleChange}
            placeholder="Alex Morgan"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">
            Mobile Number *
          </label>
          <input
            type="tel"
            name="phone"
            required
            maxLength={10}
            value={form.phone}
            onChange={handleChange}
            placeholder="9876543210"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">
            House / Flat Number *
          </label>
          <input
            type="text"
            name="houseNumber"
            required
            value={form.houseNumber}
            onChange={handleChange}
            placeholder="Flat 402, Skyview"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">
            Street / Road *
          </label>
          <input
            type="text"
            name="street"
            required
            value={form.street}
            onChange={handleChange}
            placeholder="100 Feet Road, Indiranagar"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">City *</label>
          <input
            type="text"
            name="city"
            required
            value={form.city}
            onChange={handleChange}
            placeholder="Bengaluru"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">District</label>
          <input
            type="text"
            name="district"
            value={form.district}
            onChange={handleChange}
            placeholder="Bengaluru Urban"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">State *</label>
          <input
            type="text"
            name="state"
            required
            value={form.state}
            onChange={handleChange}
            placeholder="Karnataka"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-neutral-700">
            PIN Code (6-digit) *
          </label>
          <input
            type="text"
            name="pincode"
            required
            maxLength={6}
            value={form.pincode}
            onChange={handleChange}
            placeholder="560038"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-neutral-700">Landmark</label>
          <input
            type="text"
            name="landmark"
            value={form.landmark}
            onChange={handleChange}
            placeholder="Near Metro Station (optional)"
            className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-2">
          {['Home', 'Office', 'Other'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, addressType: type }))}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                form.addressType === type
                  ? 'bg-neutral-900 text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-400'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
          <input
            type="checkbox"
            name="isDefault"
            checked={form.isDefault}
            onChange={handleChange}
            className="h-3.5 w-3.5 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
          />
          <span>Set as default address</span>
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-neutral-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
        >
          {submitting ? 'Saving...' : 'Save Address'}
        </button>
      </div>
    </form>
  );
}
