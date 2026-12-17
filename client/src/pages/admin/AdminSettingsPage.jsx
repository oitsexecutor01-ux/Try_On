export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Configure store preferences, currency, and media storage settings.
        </p>
      </div>

      <div className="max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-700">Store Name</label>
            <input
              type="text"
              defaultValue="TRYON Studio"
              className="mt-1.5 h-10 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700">
              Accepted Product Image Formats
            </label>
            <input
              type="text"
              readOnly
              value="Transparent PNG / WebP (No automatic background removal)"
              className="mt-1.5 h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-600"
            />
          </div>

          <button
            type="button"
            className="rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
