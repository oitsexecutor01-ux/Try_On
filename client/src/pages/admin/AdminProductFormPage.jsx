import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, Loader2, Camera, Trash2, Plus } from 'lucide-react';
import ProductImageUploader from '../../components/admin/ProductImageUploader';
import { createProduct, fetchProductById, updateProduct } from '../../services/api';

const PRESET_CATEGORIES = [
  'Televisions',
  'Refrigerators',
  'Washing Machines',
  'Outerwear',
  'Footwear',
  'Accessories',
  'Tops',
  'Bottoms',
  'Bags',
];

const INITIAL_FORM = {
  name: '',
  description: '',
  sku: '',
  brand: '',
  category: '',
  subcategory: '',
  regularPrice: '',
  salePrice: '',
  stock: '0',
  width: '',
  height: '',
  depth: '',
  dimensionUnit: 'cm',
  warranty: '',
  rating: '4.5',
  isActive: true,
};

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(INITIAL_FORM);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [mainImageKey, setMainImageKey] = useState('');

  const [tryOnFile, setTryOnFile] = useState(null);
  const [tryOnPreview, setTryOnPreview] = useState('');
  const [specifications, setSpecifications] = useState([]);

  const [loadingProduct, setLoadingProduct] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;

    const loadProduct = async () => {
      setLoadingProduct(true);
      setError('');
      try {
        const res = await fetchProductById(id);
        const p = res.data;
        setForm({
          name: p.name || '',
          description: p.description || '',
          sku: p.sku || '',
          brand: p.brand || '',
          category: p.category || '',
          subcategory: p.subcategory || '',
          regularPrice: p.regularPrice ?? '',
          salePrice: p.salePrice ?? '',
          stock: p.stock ?? '0',
          width: p.width ?? '',
          height: p.height ?? '',
          depth: p.depth ?? '',
          dimensionUnit: p.dimensionUnit || 'cm',
          warranty: p.warranty || '',
          rating: p.rating ?? '0',
          isActive: p.isActive ?? true,
        });
        setSpecifications(p.specifications || []);

        const imgs = p.images || [];
        setExistingImages(imgs);

        const matchedMain = imgs.find((img) => img.url === p.mainImage) || imgs[0];
        if (matchedMain) {
          setMainImageKey(`existing:${matchedMain.publicId}`);
        }
        if (p.tryOnImage) {
          setTryOnPreview(p.tryOnImage);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load product details.');
      } finally {
        setLoadingProduct(false);
      }
    };

    loadProduct();
  }, [id, isEdit]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      newImages.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const discountPercentage = useMemo(() => {
    const reg = Number(form.regularPrice);
    const sale = form.salePrice === '' ? null : Number(form.salePrice);
    if (!Number.isFinite(reg) || reg <= 0 || sale === null || !Number.isFinite(sale) || sale >= reg) {
      return 0;
    }
    return Math.round(((reg - sale) / reg) * 100);
  }, [form.regularPrice, form.salePrice]);

  const handleFieldChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleAddFiles = (files) => {
    const added = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setNewImages((prev) => {
      const next = [...prev, ...added];
      if (!mainImageKey && existingImages.length === 0 && added[0]) {
        setMainImageKey(`new:${added[0].id}`);
      }
      return next;
    });
  };

  const handleRemoveExisting = (publicId) => {
    setExistingImages((prev) => {
      const next = prev.filter((img) => img.publicId !== publicId);
      if (mainImageKey === `existing:${publicId}`) {
        if (next[0]) {
          setMainImageKey(`existing:${next[0].publicId}`);
        } else if (newImages[0]) {
          setMainImageKey(`new:${newImages[0].id}`);
        } else {
          setMainImageKey('');
        }
      }
      return next;
    });
  };

  const handleRemoveNew = (itemId) => {
    setNewImages((prev) => {
      const target = prev.find((item) => item.id === itemId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const next = prev.filter((item) => item.id !== itemId);
      if (mainImageKey === `new:${itemId}`) {
        if (existingImages[0]) {
          setMainImageKey(`existing:${existingImages[0].publicId}`);
        } else if (next[0]) {
          setMainImageKey(`new:${next[0].id}`);
        } else {
          setMainImageKey('');
        }
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const regPrice = Number(form.regularPrice);
    const salePrice = form.salePrice === '' ? null : Number(form.salePrice);
    const stockNum = Number(form.stock);

    if (!Number.isFinite(regPrice) || regPrice < 0) {
      setError('Regular price must be a valid non-negative number.');
      return;
    }
    if (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > regPrice)) {
      setError('Sale price must be a non-negative number less than or equal to regular price.');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setError('Stock quantity must be a valid non-negative whole number.');
      return;
    }

    const combinedKeys = [
      ...existingImages.map((img) => `existing:${img.publicId}`),
      ...newImages.map((item) => `new:${item.id}`),
    ];
    const mainIdx = Math.max(0, combinedKeys.indexOf(mainImageKey));

    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('description', form.description.trim());
    payload.append('sku', form.sku.trim().toUpperCase());
    payload.append('brand', form.brand.trim());
    payload.append('category', form.category.trim());
    payload.append('subcategory', form.subcategory.trim());
    payload.append('regularPrice', String(regPrice));
    payload.append('salePrice', salePrice === null ? '' : String(salePrice));
    payload.append('stock', String(stockNum));
    payload.append('width', form.width === '' ? '' : String(form.width));
    payload.append('height', form.height === '' ? '' : String(form.height));
    payload.append('depth', form.depth === '' ? '' : String(form.depth));
    payload.append('dimensionUnit', form.dimensionUnit || 'cm');
    payload.append('warranty', form.warranty.trim());
    payload.append('rating', String(form.rating || 0));
    payload.append(
      'specifications',
      JSON.stringify(specifications.filter((s) => s.key.trim() && s.value.trim()))
    );
    payload.append('isActive', String(form.isActive));
    payload.append('mainImageIndex', String(mainIdx));

    if (isEdit) {
      payload.append(
        'existingImages',
        JSON.stringify(existingImages.map((img) => img.publicId))
      );
    }

    newImages.forEach((item) => {
      payload.append('images', item.file);
    });

    if (tryOnFile) {
      payload.append('tryOnImage', tryOnFile);
    } else if (isEdit && !tryOnPreview) {
      payload.append('tryOnImage', '');
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await updateProduct(id, payload);
      } else {
        await createProduct(payload);
      }
      navigate('/admin/products');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to save product. Please check your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProduct) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading product...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition hover:text-neutral-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-neutral-900">
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h1>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-base font-semibold text-neutral-900">Basic Information</h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            Core catalog details, SKU identifier, and category placement.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                required
                value={form.name}
                onChange={handleFieldChange}
                placeholder="e.g. Merino Wool Overcoat"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Product Description <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                required
                rows={4}
                value={form.description}
                onChange={handleFieldChange}
                placeholder="Describe materials, fit, craftsmanship, and key features..."
                className="w-full rounded-xl border border-neutral-200 p-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                SKU / Product Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="sku"
                required
                value={form.sku}
                onChange={handleFieldChange}
                placeholder="TRY-OUT-001"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm uppercase focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Brand <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="brand"
                required
                value={form.brand}
                onChange={handleFieldChange}
                placeholder="TRYON Studio"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Category <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="category"
                required
                list="tryon-category-suggestions"
                value={form.category}
                onChange={handleFieldChange}
                placeholder="Outerwear"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
              <datalist id="tryon-category-suggestions">
                {PRESET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Subcategory
              </label>
              <input
                type="text"
                name="subcategory"
                value={form.subcategory}
                onChange={handleFieldChange}
                placeholder="e.g. Wool Coats"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Pricing & Inventory */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">Pricing &amp; Inventory</h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Set regular price, optional sale price, and available stock.
              </p>
            </div>
            {discountPercentage > 0 && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                {discountPercentage}% Discount Applied
              </span>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Regular Price ($) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="regularPrice"
                required
                min="0"
                step="0.01"
                value={form.regularPrice}
                onChange={handleFieldChange}
                placeholder="290.00"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Sale Price ($)
              </label>
              <input
                type="number"
                name="salePrice"
                min="0"
                step="0.01"
                value={form.salePrice}
                onChange={handleFieldChange}
                placeholder="Optional"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Discount (%)
              </label>
              <input
                type="text"
                readOnly
                value={`${discountPercentage}%`}
                className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm font-medium text-neutral-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Stock Quantity <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="stock"
                required
                min="0"
                step="1"
                value={form.stock}
                onChange={handleFieldChange}
                placeholder="25"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3 border-t border-neutral-100 pt-4">
            <input
              id="isActive"
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleFieldChange}
              className="h-4 w-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-neutral-800">
              Active in Storefront
            </label>
            <span className="text-xs text-neutral-400">
              (Inactive products remain hidden from customers)
            </span>
          </div>
        </section>

        {/* Physical Dimensions (for AR Scale) */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6">
          <h2 className="text-base font-semibold text-neutral-900">
            Product Dimensions (AR Scale)
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            Actual physical dimensions displayed in the Try Now AR camera preview.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">Width</label>
              <input
                type="number"
                name="width"
                min="0"
                step="0.1"
                value={form.width}
                onChange={handleFieldChange}
                placeholder="e.g. 122"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">Height</label>
              <input
                type="number"
                name="height"
                min="0"
                step="0.1"
                value={form.height}
                onChange={handleFieldChange}
                placeholder="e.g. 71"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">Depth</label>
              <input
                type="number"
                name="depth"
                min="0"
                step="0.1"
                value={form.depth}
                onChange={handleFieldChange}
                placeholder="e.g. 6"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">Unit</label>
              <select
                name="dimensionUnit"
                value={form.dimensionUnit}
                onChange={handleFieldChange}
                className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm focus:border-neutral-900 focus:outline-none"
              >
                <option value="cm">cm</option>
                <option value="in">in</option>
                <option value="mm">mm</option>
              </select>
            </div>
          </div>

          {/* Warranty, Rating & Key Specifications */}
          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-neutral-100 pt-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">Warranty</label>
              <input
                type="text"
                name="warranty"
                value={form.warranty}
                onChange={handleFieldChange}
                placeholder="e.g. 2 Years Comprehensive + 10 Years Compressor"
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-neutral-700">
                Customer Rating (0 - 5)
              </label>
              <input
                type="number"
                name="rating"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={handleFieldChange}
                className="h-11 w-full rounded-xl border border-neutral-200 px-3.5 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 border-t border-neutral-100 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900">Specifications</h3>
                <p className="text-xs text-neutral-500">
                  Used for product details and side-by-side comparison.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSpecifications((prev) => [...prev, { key: '', value: '' }])}
                className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Spec
              </button>
            </div>

            {specifications.length > 0 && (
              <div className="mt-3 space-y-2.5">
                {specifications.map((spec, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <input
                      type="text"
                      value={spec.key}
                      onChange={(e) =>
                        setSpecifications((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, key: e.target.value } : item))
                        )
                      }
                      placeholder="e.g. Energy Rating"
                      className="h-10 flex-1 rounded-xl border border-neutral-200 px-3 text-sm focus:border-neutral-900 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={spec.value}
                      onChange={(e) =>
                        setSpecifications((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item))
                        )
                      }
                      placeholder="e.g. 5 Star"
                      className="h-10 flex-1 rounded-xl border border-neutral-200 px-3 text-sm focus:border-neutral-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSpecifications((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove specification"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Product Images */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-neutral-900">Product Images</h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              Upload transparent PNG or WebP images, verify alpha transparency on the checkerboard,
              and select the primary product image.
            </p>
          </div>

          <ProductImageUploader
            existingImages={existingImages}
            newImages={newImages}
            mainImageKey={mainImageKey}
            onAddFiles={handleAddFiles}
            onRemoveExisting={handleRemoveExisting}
            onRemoveNew={handleRemoveNew}
            onSelectMain={setMainImageKey}
          />

          {/* Dedicated Try Now Transparent PNG Overlay */}
          <div className="mt-6 border-t border-neutral-200 pt-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                  <Camera className="h-4 w-4 text-neutral-700" />
                  Try Now Camera Overlay (Transparent PNG)
                </h3>
                <p className="mt-0.5 text-xs text-neutral-500">
                  Upload a manually background-removed transparent PNG for the AR camera preview.
                  If omitted, the primary transparent product image will be used.
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:border-neutral-400">
                <input
                  type="file"
                  accept=".png,.webp,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!['image/png', 'image/webp'].includes(file.type)) {
                      setError('Try Now overlay must be a transparent PNG or WebP image.');
                      return;
                    }
                    setTryOnFile(file);
                    setTryOnPreview(URL.createObjectURL(file));
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                Upload Transparent PNG
              </label>
            </div>

            {tryOnPreview && (
              <div className="mt-4 flex items-center gap-4">
                <div className="checkerboard-bg relative flex h-28 w-28 items-center justify-center rounded-2xl border border-neutral-200 p-3">
                  <img
                    src={tryOnPreview}
                    alt="Try Now Overlay Preview"
                    className="h-full w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setTryOnFile(null);
                      setTryOnPreview('');
                    }}
                    title="Remove Try Now overlay"
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 shadow-xs hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                <div className="text-xs text-neutral-500">
                  <p className="font-medium text-neutral-800">
                    {tryOnFile ? tryOnFile.name : 'Saved Try Now Overlay'}
                  </p>
                  <p className="mt-0.5">Verified on checkerboard alpha background.</p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Link
            to="/admin/products"
            className="rounded-full border border-neutral-200 bg-white px-5 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isEdit ? 'Updating...' : 'Saving & Uploading...'}
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {isEdit ? 'Update Product' : 'Save Product'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
