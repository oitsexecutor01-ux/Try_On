import { useRef, useState } from 'react';
import {
  UploadCloud,
  Star,
  Trash2,
  Image as ImageIcon,
  AlertCircle,
  Grid,
  Sparkles,
} from 'lucide-react';

const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_IMAGES = 10;

export default function ProductImageUploader({
  existingImages = [],
  newImages = [],
  mainImageKey,
  onAddFiles,
  onRemoveExisting,
  onRemoveNew,
  onSelectMain,
}) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [previewBg, setPreviewBg] = useState('checkerboard'); // 'checkerboard' | 'studio'

  const allItems = [
    ...existingImages.map((img) => ({
      key: `existing:${img.publicId}`,
      type: 'existing',
      url: img.url,
      publicId: img.publicId,
      label: img.format ? img.format.toUpperCase() : 'CLOUD',
      name: img.publicId.split('/').pop(),
    })),
    ...newImages.map((item) => ({
      key: `new:${item.id}`,
      type: 'new',
      id: item.id,
      url: item.previewUrl,
      label: item.file.type.split('/')[1]?.toUpperCase() || 'NEW',
      name: item.file.name,
      sizeKB: Math.round(item.file.size / 1024),
    })),
  ];

  const mainItem = allItems.find((item) => item.key === mainImageKey) || allItems[0] || null;

  const processFiles = (fileList) => {
    setValidationError('');
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    if (allItems.length + incoming.length > MAX_IMAGES) {
      setValidationError(`You can attach up to ${MAX_IMAGES} images per product.`);
      return;
    }

    const validFiles = [];
    const rejected = [];

    for (const file of incoming) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        rejected.push(`"${file.name}" (unsupported format — use PNG, JPG, JPEG, or WebP)`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        rejected.push(`"${file.name}" (exceeds 5MB limit)`);
        continue;
      }
      validFiles.push(file);
    }

    if (rejected.length > 0) {
      setValidationError(`Skipped invalid files: ${rejected.join(', ')}`);
    }

    if (validFiles.length > 0) {
      onAddFiles(validFiles);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    processFiles(e.dataTransfer.files);
  };

  return (
    <div className="space-y-5">
      {/* Transparency Guideline Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/80 p-3.5 text-xs text-neutral-600">
        <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" />
        <div>
          <p className="font-semibold text-neutral-900">
            Transparent Background Standard (PNG / WebP)
          </p>
          <p className="mt-0.5 leading-relaxed">
            Upload manually cut-out transparent PNG or WebP images. Alpha transparency is preserved
            without automatic background removal or JPEG conversion. JPG/JPEG is also supported.
          </p>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragActive
            ? 'border-neutral-900 bg-neutral-100/70'
            : 'border-neutral-300 bg-white hover:border-neutral-400 hover:bg-neutral-50/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-100 text-neutral-700">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-semibold text-neutral-900">
          Click to upload or drag &amp; drop product images
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          PNG, WebP (transparent recommended), JPG, JPEG • Max 5MB per file • Up to {MAX_IMAGES} images
        </p>
      </div>

      {validationError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Main Image Large Preview + Thumbnail Grid */}
      {allItems.length > 0 && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Larger Main Image Preview */}
          <div className="lg:col-span-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                Main Image Preview
              </span>
              <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPreviewBg('checkerboard')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                    previewBg === 'checkerboard'
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Grid className="h-3 w-3" />
                  Alpha
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewBg('studio')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                    previewBg === 'studio'
                      ? 'bg-neutral-900 text-white'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  Studio
                </button>
              </div>
            </div>

            <div
              className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-neutral-200 p-6 ${
                previewBg === 'checkerboard'
                  ? 'checkerboard-bg'
                  : 'bg-gradient-to-b from-stone-100/90 via-stone-100/50 to-stone-200/70'
              }`}
            >
              {mainItem && (
                <>
                  <img
                    src={mainItem.url}
                    alt={mainItem.name}
                    className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(15,23,42,0.12)]"
                  />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-neutral-900/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    Primary ({mainItem.label})
                  </span>
                </>
              )}
            </div>
            {mainItem && (
              <p className="mt-2 truncate text-xs text-neutral-500">
                {mainItem.name}
                {mainItem.sizeKB ? ` • ${mainItem.sizeKB} KB` : ''}
              </p>
            )}
          </div>

          {/* Image Grid */}
          <div className="lg:col-span-7">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                Uploaded Images ({allItems.length}/{MAX_IMAGES})
              </span>
              <span className="text-[11px] text-neutral-400">
                Click &ldquo;Set Main&rdquo; to change primary image
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {allItems.map((item) => {
                const isMain = mainItem?.key === item.key;

                return (
                  <div
                    key={item.key}
                    className={`group relative flex flex-col overflow-hidden rounded-xl border bg-white transition ${
                      isMain
                        ? 'border-neutral-900 ring-1 ring-neutral-900'
                        : 'border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="checkerboard-bg relative flex aspect-square items-center justify-center p-3">
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />

                      <span className="absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-700 shadow-2xs">
                        {item.label}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          item.type === 'existing'
                            ? onRemoveExisting(item.publicId)
                            : onRemoveNew(item.id)
                        }
                        title="Remove image"
                        aria-label={`Remove ${item.name}`}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-neutral-600 shadow-xs transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-1 border-t border-neutral-100 px-2.5 py-2">
                      <span className="truncate text-[11px] text-neutral-500">{item.name}</span>
                      {isMain ? (
                        <span className="shrink-0 rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Main
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectMain(item.key)}
                          className="shrink-0 rounded-full border border-neutral-200 px-2 py-0.5 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
                        >
                          Set Main
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
