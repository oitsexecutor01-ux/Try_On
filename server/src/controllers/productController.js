import mongoose from 'mongoose';
import Product, { calculateDiscountPercentage, slugifyText } from '../models/Product.js';
import {
  uploadMultipleProductImages,
  uploadProductImageBuffer,
  deleteMultipleImages,
  deleteImage,
} from '../services/cloudinaryService.js';

const parseBoolean = (value, defaultValue = true) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
  }
  return defaultValue;
};

const parseNumberOrNull = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
};

const parseSpecifications = (raw) => {
  if (!raw) return [];
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((item) => item && String(item.key || '').trim() && String(item.value || '').trim())
    .map((item) => ({
      key: String(item.key).trim(),
      value: String(item.value).trim(),
    }));
};

const generateUniqueSlug = async (baseText, excludeId = null) => {
  const baseSlug = slugifyText(baseText) || `product-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const exists = await Product.exists(query);
    if (!exists) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

const validateProductInput = (body, isUpdate = false) => {
  const errors = [];

  const requiredFields = ['name', 'description', 'sku', 'brand', 'category'];
  if (!isUpdate) {
    for (const field of requiredFields) {
      if (!body[field] || !String(body[field]).trim()) {
        errors.push(`${field} is required`);
      }
    }
    if (body.regularPrice === undefined || body.regularPrice === '') {
      errors.push('regularPrice is required');
    }
    if (body.stock === undefined || body.stock === '') {
      errors.push('stock is required');
    }
  } else {
    for (const field of requiredFields) {
      if (body[field] !== undefined && !String(body[field]).trim()) {
        errors.push(`${field} cannot be empty`);
      }
    }
  }

  const regularPrice =
    body.regularPrice !== undefined ? Number(body.regularPrice) : undefined;
  const salePrice =
    body.salePrice !== undefined ? parseNumberOrNull(body.salePrice) : undefined;
  const stock = body.stock !== undefined ? Number(body.stock) : undefined;

  if (regularPrice !== undefined) {
    if (!Number.isFinite(regularPrice) || regularPrice < 0) {
      errors.push('Regular price must be a valid non-negative number');
    }
  }

  if (salePrice !== undefined && salePrice !== null) {
    if (!Number.isFinite(salePrice) || salePrice < 0) {
      errors.push('Sale price must be a valid non-negative number');
    } else if (regularPrice !== undefined && Number.isFinite(regularPrice) && salePrice > regularPrice) {
      errors.push('Sale price cannot be greater than regular price');
    }
  }

  if (stock !== undefined) {
    if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock)) {
      errors.push('Stock must be a valid non-negative whole number');
    }
  }

  for (const dimField of ['width', 'height', 'depth']) {
    if (body[dimField] !== undefined && body[dimField] !== '' && body[dimField] !== null) {
      const val = Number(body[dimField]);
      if (!Number.isFinite(val) || val < 0) {
        errors.push(`${dimField} must be a valid non-negative number`);
      }
    }
  }

  return errors;
};

/**
 * POST /api/products
 * Create a new product and upload transparent PNG/WebP or JPG/JPEG images to Cloudinary.
 */
export const createProduct = async (req, res, next) => {
  let uploadedImages = [];
  let uploadedTryOn = null;

  try {
    const errors = validateProductInput(req.body, false);
    if (errors.length > 0) {
      res.status(400);
      return next(new Error(errors.join('. ')));
    }

    const normalizedSku = String(req.body.sku).trim().toUpperCase();
    const existingSku = await Product.exists({ sku: normalizedSku });
    if (existingSku) {
      res.status(409);
      return next(new Error(`A product with SKU "${normalizedSku}" already exists.`));
    }

    if (req.files && req.files.length > 0) {
      uploadedImages = await uploadMultipleProductImages(req.files, {
        folder: 'tryon/products',
      });
    }

    if (req.tryOnFile) {
      uploadedTryOn = await uploadProductImageBuffer(req.tryOnFile.buffer, req.tryOnFile, {
        folder: 'tryon/products/tryon',
      });
    }

    const regularPrice = Number(req.body.regularPrice);
    const salePrice = parseNumberOrNull(req.body.salePrice);
    const stock = Number(req.body.stock);
    const mainImageIndex = Number.isInteger(Number(req.body.mainImageIndex))
      ? Number(req.body.mainImageIndex)
      : 0;

    const mainImage =
      uploadedImages[mainImageIndex]?.url || uploadedImages[0]?.url || '';
    const tryOnImage =
      uploadedTryOn?.url ||
      (req.body.tryOnImage ? String(req.body.tryOnImage).trim() : '') ||
      uploadedImages.find((img) => img.format === 'png' || img.format === 'webp')?.url ||
      mainImage;

    const slug = await generateUniqueSlug(req.body.slug || req.body.name);

    const product = await Product.create({
      name: String(req.body.name).trim(),
      slug,
      description: String(req.body.description).trim(),
      sku: normalizedSku,
      brand: String(req.body.brand).trim(),
      category: String(req.body.category).trim(),
      subcategory: req.body.subcategory ? String(req.body.subcategory).trim() : '',
      regularPrice,
      salePrice,
      discountPercentage: calculateDiscountPercentage(regularPrice, salePrice),
      stock,
      images: uploadedImages,
      mainImage,
      tryOnImage,
      tryOnImagePublicId: uploadedTryOn?.publicId || '',
      width: parseNumberOrNull(req.body.width),
      height: parseNumberOrNull(req.body.height),
      depth: parseNumberOrNull(req.body.depth),
      dimensionUnit: ['cm', 'in', 'mm'].includes(req.body.dimensionUnit)
        ? req.body.dimensionUnit
        : 'cm',
      warranty: req.body.warranty ? String(req.body.warranty).trim() : '',
      specifications: parseSpecifications(req.body.specifications),
      rating: req.body.rating !== undefined && req.body.rating !== '' ? Math.min(5, Math.max(0, Number(req.body.rating) || 0)) : 0,
      isActive: parseBoolean(req.body.isActive, true),
    });

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    if (uploadedImages.length > 0) {
      await deleteMultipleImages(uploadedImages.map((img) => img.publicId));
    }
    if (uploadedTryOn?.publicId) {
      await deleteImage(uploadedTryOn.publicId).catch(() => {});
    }
    if (error.code === 11000) {
      res.status(409);
      return next(new Error('Duplicate SKU or slug detected.'));
    }
    next(error);
  }
};

/**
 * GET /api/products
 * List products with server-side search, category, subcategory, brand, price range,
 * availability, discount, sorting, and pagination.
 */
export const getProducts = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      subcategory = '',
      brand = '',
      minPrice,
      maxPrice,
      inStock,
      minDiscount,
      onSale,
      status = 'active',
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const match = {};

    if (status === 'active') {
      match.isActive = true;
    } else if (status === 'inactive') {
      match.isActive = false;
    }

    const escapeRegex = (str) => str.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    if (category && category !== 'All') {
      const cats = String(category)
        .split(',')
        .map((c) => c.trim())
        .filter((c) => c && c !== 'All');
      if (cats.length === 1) {
        match.category = { $regex: new RegExp(`^${escapeRegex(cats[0])}$`, 'i') };
      } else if (cats.length > 1) {
        match.category = { $in: cats.map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) };
      }
    }

    if (subcategory && subcategory !== 'All') {
      match.subcategory = { $regex: new RegExp(`^${escapeRegex(subcategory)}$`, 'i') };
    }

    if (brand && brand !== 'All') {
      const brands = String(brand)
        .split(',')
        .map((b) => b.trim())
        .filter((b) => b && b !== 'All');
      if (brands.length === 1) {
        match.brand = { $regex: new RegExp(`^${escapeRegex(brands[0])}$`, 'i') };
      } else if (brands.length > 1) {
        match.brand = { $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')) };
      }
    }

    if (inStock === 'true') {
      match.stock = { $gt: 0 };
    } else if (inStock === 'false') {
      match.stock = { $lte: 0 };
    }

    if (onSale === 'true') {
      match.discountPercentage = { $gt: 0 };
    } else if (minDiscount !== undefined && minDiscount !== '') {
      const minDiscNum = Number(minDiscount);
      if (Number.isFinite(minDiscNum) && minDiscNum > 0) {
        match.discountPercentage = { $gte: minDiscNum };
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search), 'i');
      match.$or = [
        { name: regex },
        { sku: regex },
        { brand: regex },
        { category: regex },
        { subcategory: regex },
      ];
    }

    // Price range filter on effective price (salePrice if set, else regularPrice)
    const priceMatch = {};
    if (minPrice !== undefined && minPrice !== '') {
      const minP = Number(minPrice);
      if (Number.isFinite(minP) && minP >= 0) {
        priceMatch.$gte = minP;
      }
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      const maxP = Number(maxPrice);
      if (Number.isFinite(maxP) && maxP >= 0) {
        priceMatch.$lte = maxP;
      }
    }

    const sortMap = {
      featured: { discountPercentage: -1, stock: -1, createdAt: -1 },
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { effectivePrice: 1, createdAt: -1 },
      price_desc: { effectivePrice: -1, createdAt: -1 },
      name_asc: { name: 1, createdAt: -1 },
      discount_desc: { discountPercentage: -1, createdAt: -1 },
    };
    const sortOption = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const pipeline = [
      { $match: match },
      {
        $addFields: {
          effectivePrice: { $ifNull: ['$salePrice', '$regularPrice'] },
        },
      },
    ];

    if (Object.keys(priceMatch).length > 0) {
      pipeline.push({ $match: { effectivePrice: priceMatch } });
    }

    pipeline.push({
      $facet: {
        items: [{ $sort: sortOption }, { $skip: skip }, { $limit: limitNum }],
        totalCount: [{ $count: 'count' }],
      },
    });

    const facetScopeMatch = status === 'inactive' ? { isActive: false } : status === 'all' ? {} : { isActive: true };

    const [aggResult, categoryFacets, brandFacets] = await Promise.all([
      Product.aggregate(pipeline),
      Product.aggregate([
        { $match: facetScopeMatch },
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            subcategories: { $addToSet: '$subcategory' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Product.aggregate([
        { $match: facetScopeMatch },
        { $group: { _id: '$brand', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const products = aggResult[0]?.items || [];
    const total = aggResult[0]?.totalCount[0]?.count || 0;

    const categoryCounts = categoryFacets
      .filter((c) => c._id)
      .map((c) => ({
        name: c._id,
        count: c.count,
        subcategories: (c.subcategories || []).filter(Boolean).sort(),
      }));

    const brands = brandFacets
      .filter((b) => b._id)
      .map((b) => ({ name: b._id, count: b.count }));

    res.json({
      success: true,
      data: products,
      categories: categoryCounts.map((c) => c.name),
      categoryCounts,
      brands,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/compare?ids=id1,id2,...
 * Fetch up to 4 active products for side-by-side comparison.
 */
export const compareProducts = async (req, res, next) => {
  try {
    const rawIds = String(req.query.ids || '')
      .split(',')
      .map((id) => id.trim())
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const uniqueIds = [...new Set(rawIds)];

    if (uniqueIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    if (uniqueIds.length > 4) {
      res.status(400);
      return next(new Error('You can compare a maximum of 4 products at a time.'));
    }

    const products = await Product.find({
      _id: { $in: uniqueIds },
      isActive: true,
    }).lean();

    // Preserve requested order
    const byId = new Map(products.map((p) => [p._id.toString(), p]));
    const ordered = uniqueIds.map((id) => byId.get(id)).filter(Boolean);

    res.json({
      success: true,
      data: ordered,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/products/:id
 * Fetch single product by MongoDB _id or slug.
 */
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id.toLowerCase() };

    const product = await Product.findOne(query).lean();
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/products/:id
 * Update product details, add new images, remove deleted images from Cloudinary, and update mainImage.
 */
export const updateProduct = async (req, res, next) => {
  let newlyUploadedImages = [];
  let uploadedTryOn = null;

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    const product = await Product.findById(id);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    const errors = validateProductInput(
      {
        ...req.body,
        regularPrice:
          req.body.regularPrice !== undefined ? req.body.regularPrice : product.regularPrice,
        salePrice:
          req.body.salePrice !== undefined ? req.body.salePrice : product.salePrice,
      },
      true
    );
    if (errors.length > 0) {
      res.status(400);
      return next(new Error(errors.join('. ')));
    }

    if (req.body.sku !== undefined) {
      const normalizedSku = String(req.body.sku).trim().toUpperCase();
      if (normalizedSku !== product.sku) {
        const duplicateSku = await Product.exists({ sku: normalizedSku, _id: { $ne: product._id } });
        if (duplicateSku) {
          res.status(409);
          return next(new Error(`A product with SKU "${normalizedSku}" already exists.`));
        }
        product.sku = normalizedSku;
      }
    }

    // Determine which existing images to retain
    let keptImages = product.images;
    let removedPublicIds = [];

    if (req.body.existingImages !== undefined) {
      let parsedExisting = req.body.existingImages;
      if (typeof parsedExisting === 'string') {
        try {
          parsedExisting = JSON.parse(parsedExisting);
        } catch {
          res.status(400);
          return next(new Error('existingImages must be a valid JSON array.'));
        }
      }

      if (!Array.isArray(parsedExisting)) {
        res.status(400);
        return next(new Error('existingImages must be an array.'));
      }

      const keepPublicIds = new Set(
        parsedExisting.map((item) => (typeof item === 'string' ? item : item?.publicId)).filter(Boolean)
      );

      keptImages = product.images.filter((img) => keepPublicIds.has(img.publicId));
      removedPublicIds = product.images
        .filter((img) => !keepPublicIds.has(img.publicId))
        .map((img) => img.publicId);
    }

    // Upload any new images
    if (req.files && req.files.length > 0) {
      newlyUploadedImages = await uploadMultipleProductImages(req.files, {
        folder: 'tryon/products',
      });
    }

    if (req.tryOnFile) {
      uploadedTryOn = await uploadProductImageBuffer(req.tryOnFile.buffer, req.tryOnFile, {
        folder: 'tryon/products/tryon',
      });
    }

    const combinedImages = [...keptImages, ...newlyUploadedImages];

    // Update scalar fields
    if (req.body.name !== undefined) {
      const trimmedName = String(req.body.name).trim();
      if (trimmedName !== product.name) {
        product.name = trimmedName;
        if (!req.body.slug) {
          product.slug = await generateUniqueSlug(trimmedName, product._id);
        }
      }
    }
    if (req.body.slug !== undefined && String(req.body.slug).trim()) {
      product.slug = await generateUniqueSlug(req.body.slug, product._id);
    }
    if (req.body.description !== undefined) {
      product.description = String(req.body.description).trim();
    }
    if (req.body.brand !== undefined) {
      product.brand = String(req.body.brand).trim();
    }
    if (req.body.category !== undefined) {
      product.category = String(req.body.category).trim();
    }
    if (req.body.subcategory !== undefined) {
      product.subcategory = String(req.body.subcategory).trim();
    }
    if (req.body.regularPrice !== undefined) {
      product.regularPrice = Number(req.body.regularPrice);
    }
    if (req.body.salePrice !== undefined) {
      product.salePrice = parseNumberOrNull(req.body.salePrice);
    }
    if (req.body.stock !== undefined) {
      product.stock = Number(req.body.stock);
    }
    if (req.body.width !== undefined) {
      product.width = parseNumberOrNull(req.body.width);
    }
    if (req.body.height !== undefined) {
      product.height = parseNumberOrNull(req.body.height);
    }
    if (req.body.depth !== undefined) {
      product.depth = parseNumberOrNull(req.body.depth);
    }
    if (req.body.dimensionUnit !== undefined && ['cm', 'in', 'mm'].includes(req.body.dimensionUnit)) {
      product.dimensionUnit = req.body.dimensionUnit;
    }
    if (req.body.warranty !== undefined) {
      product.warranty = String(req.body.warranty).trim();
    }
    if (req.body.specifications !== undefined) {
      product.specifications = parseSpecifications(req.body.specifications);
    }
    if (req.body.rating !== undefined && req.body.rating !== '') {
      const r = Number(req.body.rating);
      if (Number.isFinite(r) && r >= 0 && r <= 5) {
        product.rating = r;
      }
    }
    if (req.body.isActive !== undefined) {
      product.isActive = parseBoolean(req.body.isActive, product.isActive);
    }

    product.images = combinedImages;

    // Resolve primary image selection
    if (req.body.mainImageIndex !== undefined && req.body.mainImageIndex !== '') {
      const idx = Number(req.body.mainImageIndex);
      if (Number.isInteger(idx) && combinedImages[idx]) {
        product.mainImage = combinedImages[idx].url;
      }
    } else if (req.body.mainImage !== undefined) {
      const requestedMain = String(req.body.mainImage).trim();
      const existsInCombined = combinedImages.some((img) => img.url === requestedMain);
      product.mainImage = existsInCombined ? requestedMain : combinedImages[0]?.url || '';
    } else {
      const stillExists = combinedImages.some((img) => img.url === product.mainImage);
      if (!stillExists) {
        product.mainImage = combinedImages[0]?.url || '';
      }
    }

    const oldTryOnPublicId = product.tryOnImagePublicId;
    if (uploadedTryOn) {
      product.tryOnImage = uploadedTryOn.url;
      product.tryOnImagePublicId = uploadedTryOn.publicId;
    } else if (req.body.tryOnImage !== undefined) {
      product.tryOnImage = String(req.body.tryOnImage).trim();
    } else if (!product.tryOnImage) {
      product.tryOnImage = product.mainImage;
    }

    await product.save();

    // Remove deleted old images from Cloudinary after DB save succeeds
    if (removedPublicIds.length > 0) {
      await deleteMultipleImages(removedPublicIds);
    }
    if (uploadedTryOn && oldTryOnPublicId) {
      await deleteImage(oldTryOnPublicId).catch(() => {});
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    if (newlyUploadedImages.length > 0) {
      await deleteMultipleImages(newlyUploadedImages.map((img) => img.publicId));
    }
    if (uploadedTryOn?.publicId) {
      await deleteImage(uploadedTryOn.publicId).catch(() => {});
    }
    if (error.code === 11000) {
      res.status(409);
      return next(new Error('Duplicate SKU or slug detected.'));
    }
    next(error);
  }
};

/**
 * DELETE /api/products/:id
 * Delete product from MongoDB and remove all associated images from Cloudinary.
 */
export const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    const product = await Product.findById(id);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    const publicIds = (product.images || []).map((img) => img.publicId).filter(Boolean);
    if (product.tryOnImagePublicId) {
      publicIds.push(product.tryOnImagePublicId);
    }

    await product.deleteOne();

    if (publicIds.length > 0) {
      await deleteMultipleImages(publicIds);
    }

    res.json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/products/:id/status
 * Activate or deactivate a product.
 */
export const toggleProductStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    const product = await Product.findById(id);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    if (req.body && req.body.isActive !== undefined) {
      product.isActive = parseBoolean(req.body.isActive, !product.isActive);
    } else {
      product.isActive = !product.isActive;
    }

    await product.save();

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};
