import mongoose from 'mongoose';
import Wishlist from '../models/Wishlist.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { formatCartResponse, getEffectiveProductPrice } from './cartController.js';

const getOrCreateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }
  return wishlist;
};

const formatWishlistResponse = async (wishlistDoc) => {
  await wishlistDoc.populate('products');
  const validProducts = (wishlistDoc.products || []).filter(Boolean);

  if (validProducts.length !== wishlistDoc.products.length) {
    wishlistDoc.products = validProducts.map((p) => p._id);
    await wishlistDoc.save();
  }

  return {
    products: validProducts,
    count: validProducts.length,
    updatedAt: wishlistDoc.updatedAt,
  };
};

/**
 * GET /api/wishlist
 */
export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await getOrCreateWishlist(req.user._id);
    const data = await formatWishlistResponse(wishlist);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/wishlist/add
 */
export const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      res.status(404);
      return next(new Error('Product not found or inactive.'));
    }

    const wishlist = await getOrCreateWishlist(req.user._id);
    const alreadyExists = wishlist.products.some(
      (id) => id.toString() === product._id.toString()
    );

    if (!alreadyExists) {
      wishlist.products.push(product._id);
      await wishlist.save();
    }

    const data = await formatWishlistResponse(wishlist);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/wishlist/remove/:productId
 */
export const removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      res.status(400);
      return next(new Error('Invalid product ID.'));
    }

    const wishlist = await getOrCreateWishlist(req.user._id);
    wishlist.products = wishlist.products.filter((id) => id.toString() !== productId);
    await wishlist.save();

    const data = await formatWishlistResponse(wishlist);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/wishlist/move-to-cart
 */
export const moveWishlistToCart = async (req, res, next) => {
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
      return next(new Error('Product is unavailable or inactive.'));
    }

    if (product.stock <= 0) {
      res.status(400);
      return next(new Error(`"${product.name}" is currently out of stock.`));
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingItem = cart.items.find(
      (item) => item.product.toString() === product._id.toString()
    );
    const newQty = (existingItem ? existingItem.quantity : 0) + qty;
    if (newQty > product.stock) {
      res.status(400);
      return next(
        new Error(`Only ${product.stock} unit(s) of "${product.name}" available in stock.`)
      );
    }

    const livePrice = getEffectiveProductPrice(product);
    if (existingItem) {
      existingItem.quantity = newQty;
      existingItem.price = livePrice;
    } else {
      cart.items.push({
        product: product._id,
        quantity: newQty,
        price: livePrice,
      });
    }
    await cart.save();

    const wishlist = await getOrCreateWishlist(req.user._id);
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== product._id.toString()
    );
    await wishlist.save();

    const [cartData, wishlistData] = await Promise.all([
      formatCartResponse(cart),
      formatWishlistResponse(wishlist),
    ]);

    res.json({
      success: true,
      data: {
        cart: cartData,
        wishlist: wishlistData,
      },
    });
  } catch (error) {
    next(error);
  }
};
