import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
    },
    publicId: {
      type: String,
      required: [true, 'Image publicId is required'],
      trim: true,
    },
    format: {
      type: String,
      trim: true,
      lowercase: true,
    },
    width: {
      type: Number,
    },
    height: {
      type: Number,
    },
  },
  { _id: false }
);

const slugifyText = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

export const calculateDiscountPercentage = (regularPrice, salePrice) => {
  const reg = Number(regularPrice);
  const sale = salePrice === null || salePrice === undefined || salePrice === '' ? null : Number(salePrice);

  if (!Number.isFinite(reg) || reg <= 0 || sale === null || !Number.isFinite(sale) || sale >= reg) {
    return 0;
  }

  return Math.round(((reg - sale) / reg) * 100);
};

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [160, 'Product name cannot exceed 160 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
    },
    sku: {
      type: String,
      required: [true, 'SKU / Product code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [64, 'SKU cannot exceed 64 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
      maxlength: [100, 'Brand cannot exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      index: true,
    },
    subcategory: {
      type: String,
      trim: true,
      default: '',
    },
    regularPrice: {
      type: Number,
      required: [true, 'Regular price is required'],
      min: [0, 'Regular price cannot be negative'],
    },
    salePrice: {
      type: Number,
      min: [0, 'Sale price cannot be negative'],
      default: null,
      validate: {
        validator: function (value) {
          if (value === null || value === undefined) return true;
          return value <= this.regularPrice;
        },
        message: 'Sale price cannot be greater than regular price',
      },
    },
    discountPercentage: {
      type: Number,
      min: [0, 'Discount percentage cannot be negative'],
      max: [100, 'Discount percentage cannot exceed 100'],
      default: 0,
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Stock must be a whole number',
      },
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    mainImage: {
      type: String,
      trim: true,
      default: '',
    },
    tryOnImage: {
      type: String,
      trim: true,
      default: '',
    },
    tryOnImagePublicId: {
      type: String,
      trim: true,
      default: '',
    },
    width: {
      type: Number,
      min: [0, 'Width cannot be negative'],
      default: null,
    },
    height: {
      type: Number,
      min: [0, 'Height cannot be negative'],
      default: null,
    },
    depth: {
      type: Number,
      min: [0, 'Depth cannot be negative'],
      default: null,
    },
    dimensionUnit: {
      type: String,
      enum: ['cm', 'in', 'mm'],
      default: 'cm',
    },
    warranty: {
      type: String,
      trim: true,
      default: '',
    },
    specifications: [
      {
        _id: false,
        key: { type: String, trim: true, required: true },
        value: { type: String, trim: true, required: true },
      },
    ],
    rating: {
      type: Number,
      min: [0, 'Rating cannot be negative'],
      max: [5, 'Rating cannot exceed 5'],
      default: 0,
    },
    numReviews: {
      type: Number,
      min: 0,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ name: 'text', sku: 'text', brand: 'text', category: 'text' });

productSchema.pre('validate', function () {
  if (!this.slug && this.name) {
    this.slug = slugifyText(this.name);
  } else if (this.slug) {
    this.slug = slugifyText(this.slug);
  }

  this.discountPercentage = calculateDiscountPercentage(this.regularPrice, this.salePrice);

  if (this.images && this.images.length > 0) {
    const hasMain = this.mainImage && this.images.some((img) => img.url === this.mainImage);
    if (!hasMain) {
      this.mainImage = this.images[0].url;
    }
  } else if (!this.mainImage) {
    this.mainImage = '';
  }
});

const Product = mongoose.model('Product', productSchema);

export { slugifyText };
export default Product;
