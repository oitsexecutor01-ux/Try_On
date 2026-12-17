import { MapPin, Pencil, Trash2, CheckCircle2 } from 'lucide-react';

export default function AddressCard({
  address,
  selected,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
}) {
  return (
    <div
      onClick={() => onSelect?.(address._id)}
      className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
        selected
          ? 'border-neutral-900 bg-neutral-50/70 ring-1 ring-neutral-900'
          : 'border-neutral-200 bg-white hover:border-neutral-300'
      } ${onSelect ? 'cursor-pointer' : ''}`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700">
              <MapPin className="h-3 w-3" />
              {address.addressType}
            </span>
            {address.isDefault && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Default
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onEdit(address)}
              title="Edit address"
              aria-label="Edit address"
              className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(address._id)}
              title="Delete address"
              aria-label="Delete address"
              className="rounded-lg p-1.5 text-neutral-500 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <p className="mt-3 text-sm font-semibold text-neutral-900">{address.fullName}</p>
        <p className="mt-1 text-xs leading-relaxed text-neutral-600">
          {[address.houseNumber, address.street].filter(Boolean).join(', ') || address.addressLine1}
          {address.addressLine2 ? `, ${address.addressLine2}` : ''}
          {address.landmark ? ` (Near ${address.landmark})` : ''}
          <br />
          {address.city}
          {address.district ? `, ${address.district}` : ''}, {address.state} – {address.pincode}
          <br />
          {address.country || 'India'}
        </p>
        <p className="mt-2 text-xs font-medium text-neutral-700">Mobile: {address.phone}</p>
      </div>

      {!address.isDefault && (
        <div className="mt-4 border-t border-neutral-100 pt-3" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onSetDefault(address._id)}
            className="text-xs font-semibold text-neutral-700 underline-offset-2 hover:text-neutral-900 hover:underline"
          >
            Set as Default
          </button>
        </div>
      )}
    </div>
  );
}
