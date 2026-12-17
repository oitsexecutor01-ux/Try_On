import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

export const getEffectiveProductPrice = (product) => {
  if (!product) return 0;
  const reg = Number(product.regularPrice || 0);
  const sale = product.salePrice;
  if (sale !== null && sale !== undefined && Number(sale) < reg) {
    return Number(sale);
  }
  return reg;
};

export const formatCartResponse = async (cartDoc) => {
  await cartDoc.populate('items.product');

  let dirty = false;
  const validItems = [];

  for (const item of cartDoc.items) {
    if (!item.product) {
      dirty = true;
      continue;
    }

    const livePrice = getEffectiveProductPrice(item.product);
    if (item.price !== livePrice) {
      item.price = livePrice;
      dirty = true;
    }

    validItems.push(item);
  }

  if (dirty) {
    cartDoc.items = validItems;
    await cartDoc.save();
  }

  let subtotal = 0;
  let regularSubtotal = 0;
  let totalItems = 0;

  const formattedItems = validItems.map((item) => {
    const p = item.product;
    const unitPrice = getEffectiveProductPrice(p);
    const regularUnitPrice = Number(p.regularPrice || unitPrice);
    const lineSubtotal = Number((unitPrice * item.quantity).toFixed(2));

    subtotal += lineSubtotal;
    regularSubtotal += regularUnitPrice * item.quantity;
    totalItems += item.quantity;

    return {
      product: {
        _id: p._id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        brand: p.brand,
        category: p.category,
        mainImage: p.mainImage || p.images?.[0]?.url || '',
        regularPrice: p.regularPrice,
        salePrice: p.salePrice,
        discountPercentage: p.discountPercentage,
        stock: p.stock,
        isActive: p.isActive,
      },
      quantity: item.quantity,
      price: unitPrice,
      subtotal: lineSubtotal,
      isAvailable: Boolean(p.isActive && p.stock >= item.quantity && p.stock > 0),
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  const discount = Number(Math.max(0, regularSubtotal - subtotal).toFixed(2));
  const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 15;
  const estimatedTotal = Number((subtotal + shipping).toFixed(2));

  return {
    items: formattedItems,
    totalItems,
    subtotal,
    discount,
    shipping,
    estimatedTotal,
    updatedAt: cartDoc.updatedAt,
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

/**
 * GET /api/cart
 */
export const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    const formatted = await formatCartResponse(cart);
    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/cart/add
 */
export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body || {};
    const qty = Number(quantity);

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    if (!Number.isInteger(qty) || qty < 1) {
      res.status(400);
      return next(new Error('Quantity must be a positive whole number.'));
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      res.status(404);
      return next(new Error('Product is unavailable or no longer active.'));
    }

    if (product.stock <= 0) {
      res.status(400);
      return next(new Error(`"${product.name}" is currently out of stock.`));
    }

    const cart = await getOrCreateCart(req.user._id);
    const existingItem = cart.items.find(
      (item) => item.product.toString() === product._id.toString()
    );

    const newQuantity = (existingItem ? existingItem.quantity : 0) + qty;
    if (newQuantity > product.stock) {
      res.status(400);
      return next(
        new Error(`Only ${product.stock} unit(s) of "${product.name}" available in stock.`)
      );
    }

    const livePrice = getEffectiveProductPrice(product);
    if (existingItem) {
      existingItem.quantity = newQuantity;
      existingItem.price = livePrice;
    } else {
      cart.items.push({
        product: product._id,
        quantity: newQuantity,
        price: livePrice,
      });
    }

    await cart.save();
    const formatted = await formatCartResponse(cart);
    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/cart/update
 */
export const updateCartItem = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body || {};
    const qty = Number(quantity);

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    if (!Number.isInteger(qty)) {
      res.status(400);
      return next(new Error('Quantity must be a whole number.'));
    }

    const cart = await getOrCreateCart(req.user._id);
    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );

    if (itemIndex === -1) {
      res.status(404);
      return next(new Error('Product is not in your cart.'));
    }

    if (qty <= 0) {
      cart.items.splice(itemIndex, 1);
      await cart.save();
      const formatted = await formatCartResponse(cart);
      return res.json({ success: true, data: formatted });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      res.status(400);
      return next(new Error('This product is no longer active. Please remove it from your cart.'));
    }

    if (qty > product.stock) {
      res.status(400);
      return next(
        new Error(`Only ${product.stock} unit(s) of "${product.name}" available in stock.`)
      );
    }

    cart.items[itemIndex].quantity = qty;
    cart.items[itemIndex].price = getEffectiveProductPrice(product);

    await cart.save();
    const formatted = await formatCartResponse(cart);
    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/cart/remove/:productId
 */
export const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);
    await cart.save();

    const formatted = await formatCartResponse(cart);
    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/cart/clear
 */
export const clearCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();

    const formatted = await formatCartResponse(cart);
    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/cart/merge
 * Merge guest localStorage cart items into authenticated user's MongoDB cart.
 */
export const mergeGuestCart = async (req, res, next) => {
  try {
    const guestItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const cart = await getOrCreateCart(req.user._id);

    for (const guestItem of guestItems) {
      const productId = guestItem?.productId || guestItem?.product?._id || guestItem?.product;
      const qty = Number(guestItem?.quantity || 1);

      if (!mongoose.Types.ObjectId.isValid(productId) || !Number.isInteger(qty) || qty < 1) {
        continue;
      }

      const product = await Product.findById(productId);
      if (!product || !product.isActive || product.stock <= 0) {
        continue;
      }

      const livePrice = getEffectiveProductPrice(product);
      const existing = cart.items.find(
        (item) => item.product.toString() === product._id.toString()
      );

      if (existing) {
        existing.quantity = Math.min(product.stock, existing.quantity + qty);
        existing.price = livePrice;
      } else {
        cart.items.push({
          product: product._id,
          quantity: Math.min(product.stock, qty),
          price: livePrice,
        });
      }
    }

    await cart.save();
    const formatted = await formatCartResponse(cart);
    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};
