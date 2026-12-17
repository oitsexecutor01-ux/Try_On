import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import User, { INDIAN_PHONE_REGEX, INDIAN_PINCODE_REGEX } from '../models/User.js';
import { getEffectiveProductPrice } from './cartController.js';
import { ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { notifyUser } from '../services/notificationService.js';

const COUPONS = {
  TRYON10: { type: 'percent', value: 10, maxDiscount: 200, minSubtotal: 50 },
  WELCOME50: { type: 'flat', value: 50, minSubtotal: 300 },
  SAVE20: { type: 'percent', value: 20, maxDiscount: 300, minSubtotal: 150 },
};

export const calculateCouponDiscount = (code, subtotal) => {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized || !COUPONS[normalized]) {
    return { couponCode: '', couponDiscount: 0, error: normalized ? 'Invalid coupon code.' : null };
  }

  const rule = COUPONS[normalized];
  if (subtotal < rule.minSubtotal) {
    return {
      couponCode: '',
      couponDiscount: 0,
      error: `Coupon ${normalized} requires a minimum subtotal of $${rule.minSubtotal}.`,
    };
  }

  let disc = rule.type === 'percent' ? (subtotal * rule.value) / 100 : rule.value;
  if (rule.maxDiscount) {
    disc = Math.min(disc, rule.maxDiscount);
  }
  disc = Number(Math.min(subtotal, disc).toFixed(2));
  return { couponCode: normalized, couponDiscount: disc, error: null };
};

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `TRY-${datePart}-${randPart}`;
};

/**
 * Atomically deduct product stock for each order item.
 * Prevents overselling under concurrent requests and rolls back on failure.
 */
export const deductStockAtomically = async (items, session = null) => {
  const deducted = [];

  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isActive: true,
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { new: true, session }
      );

      if (!updated) {
        const err = new Error(
          `Insufficient stock or unavailable product: "${item.name}". Please review your cart.`
        );
        err.statusCode = 400;
        throw err;
      }

      deducted.push({ product: item.product, quantity: item.quantity });
    }
  } catch (error) {
    if (!session && deducted.length > 0) {
      for (const entry of deducted) {
        await Product.updateOne(
          { _id: entry.product },
          { $inc: { stock: entry.quantity } }
        ).catch(() => {});
      }
    }
    throw error;
  }
};

export const restoreStockForOrder = async (order, session = null) => {
  if (!order.stockDeducted) return;
  for (const item of order.items) {
    await Product.updateOne(
      { _id: item.product },
      { $inc: { stock: item.quantity } },
      { session }
    );
  }
  order.stockDeducted = false;
};

/**
 * Run a callback inside a MongoDB transaction when supported (replica set),
 * or fall back to direct execution on standalone MongoDB.
 */
export const runWithOptionalTransaction = async (fn) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (error) {
    const msg = error?.message || '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      error?.code === 20
    ) {
      return fn(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

const resolveShippingAddress = async (userId, body) => {
  if (body.addressId) {
    const user = await User.findById(userId).select('addresses').lean();
    const found = user?.addresses?.find((a) => a._id.toString() === body.addressId);
    if (!found) {
      const err = new Error('Selected delivery address was not found.');
      err.statusCode = 404;
      throw err;
    }
    return {
      fullName: found.fullName,
      phone: found.phone,
      houseNumber: found.houseNumber || '',
      street: found.street || '',
      addressLine1: found.addressLine1 || '',
      addressLine2: found.addressLine2 || '',
      city: found.city,
      district: found.district || '',
      state: found.state,
      pincode: found.pincode,
      landmark: found.landmark || '',
      country: found.country || 'India',
      addressType: found.addressType || 'Home',
    };
  }

  const addr = body.shippingAddress || {};
  if (!addr.fullName?.trim() || !addr.city?.trim() || !addr.state?.trim()) {
    const err = new Error('Complete delivery address (name, city, state) is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!INDIAN_PHONE_REGEX.test(String(addr.phone || '').trim())) {
    const err = new Error('Valid 10-digit Indian mobile number is required for delivery.');
    err.statusCode = 400;
    throw err;
  }
  if (!INDIAN_PINCODE_REGEX.test(String(addr.pincode || '').trim())) {
    const err = new Error('Valid 6-digit Indian PIN code is required for delivery.');
    err.statusCode = 400;
    throw err;
  }

  const houseNumber = addr.houseNumber ? String(addr.houseNumber).trim() : '';
  const street = addr.street ? String(addr.street).trim() : '';
  const addressLine1 = addr.addressLine1
    ? String(addr.addressLine1).trim()
    : [houseNumber, street].filter(Boolean).join(', ');

  if (!addressLine1) {
    const err = new Error('House number / street or Address Line 1 is required.');
    err.statusCode = 400;
    throw err;
  }

  return {
    fullName: String(addr.fullName).trim(),
    phone: String(addr.phone).trim(),
    houseNumber,
    street,
    addressLine1,
    addressLine2: addr.addressLine2 ? String(addr.addressLine2).trim() : '',
    city: String(addr.city).trim(),
    district: addr.district ? String(addr.district).trim() : '',
    state: String(addr.state).trim(),
    pincode: String(addr.pincode).trim(),
    landmark: addr.landmark ? String(addr.landmark).trim() : '',
    country: addr.country ? String(addr.country).trim() : 'India',
    addressType: addr.addressType || 'Home',
  };
};

/**
 * POST /api/orders/checkout
 * Server-side price calculation, stock check, idempotency, and order creation (COD or RAZORPAY).
 */
export const checkoutOrder = async (req, res, next) => {
  try {
    const { paymentMethod = 'COD', couponCode = '', idempotencyKey = '' } = req.body || {};

    if (!['COD', 'RAZORPAY'].includes(paymentMethod)) {
      res.status(400);
      return next(new Error('Invalid payment method. Choose COD or RAZORPAY.'));
    }

    // Idempotency check
    if (idempotencyKey && String(idempotencyKey).trim()) {
      const existingOrder = await Order.findOne({
        user: req.user._id,
        idempotencyKey: String(idempotencyKey).trim(),
      }).lean();
      if (existingOrder) {
        return res.json({ success: true, data: existingOrder, idempotent: true });
      }
    }

    const shippingAddress = await resolveShippingAddress(req.user._id, req.body || {});

    const order = await runWithOptionalTransaction(async (session) => {
      const cart = await Cart.findOne({ user: req.user._id }).session(session).populate('items.product');
      if (!cart || !cart.items || cart.items.length === 0) {
        const err = new Error('Your shopping cart is empty.');
        err.statusCode = 400;
        throw err;
      }

      let subtotal = 0;
      let regularSubtotal = 0;
      const orderItems = [];

      for (const cartItem of cart.items) {
        const p = cartItem.product;
        if (!p || !p.isActive) {
          const err = new Error('One or more items in your cart are no longer available.');
          err.statusCode = 400;
          throw err;
        }
        if (p.stock < cartItem.quantity) {
          const err = new Error(
            `Only ${p.stock} unit(s) of "${p.name}" available in stock.`
          );
          err.statusCode = 400;
          throw err;
        }

        const unitPrice = getEffectiveProductPrice(p);
        const regularPrice = Number(p.regularPrice || unitPrice);
        const lineSubtotal = Number((unitPrice * cartItem.quantity).toFixed(2));

        subtotal += lineSubtotal;
        regularSubtotal += regularPrice * cartItem.quantity;

        orderItems.push({
          product: p._id,
          name: p.name,
          sku: p.sku,
          brand: p.brand || '',
          image: p.mainImage || p.images?.[0]?.url || '',
          quantity: cartItem.quantity,
          unitPrice,
          regularPrice,
          subtotal: lineSubtotal,
        });
      }

      subtotal = Number(subtotal.toFixed(2));
      const discount = Number(Math.max(0, regularSubtotal - subtotal).toFixed(2));

      const couponResult = calculateCouponDiscount(couponCode, subtotal);
      if (couponResult.error) {
        const err = new Error(couponResult.error);
        err.statusCode = 400;
        throw err;
      }

      const discountedSubtotal = Math.max(0, subtotal - couponResult.couponDiscount);
      const deliveryCharges = discountedSubtotal >= 200 || discountedSubtotal === 0 ? 0 : 15;
      const finalTotal = Number((discountedSubtotal + deliveryCharges).toFixed(2));

      // COD availability rule (e.g. up to $5000)
      if (paymentMethod === 'COD' && finalTotal > 5000) {
        const err = new Error('Cash on Delivery is available for orders up to $5,000 only.');
        err.statusCode = 400;
        throw err;
      }

      let stockDeducted = false;
      if (paymentMethod === 'COD') {
        await deductStockAtomically(orderItems, session);
        stockDeducted = true;
      }

      const [createdOrder] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            user: req.user._id,
            items: orderItems,
            shippingAddress,
            subtotal,
            discount,
            couponCode: couponResult.couponCode,
            couponDiscount: couponResult.couponDiscount,
            deliveryCharges,
            finalTotal,
            paymentMethod,
            paymentStatus: 'PENDING',
            orderStatus: paymentMethod === 'COD' ? 'CONFIRMED' : 'PENDING',
            idempotencyKey: idempotencyKey ? String(idempotencyKey).trim() : '',
            stockDeducted,
          },
        ],
        { session }
      );

      if (paymentMethod === 'COD') {
        await Payment.create(
          [
            {
              order: createdOrder._id,
              user: req.user._id,
              method: 'COD',
              amount: finalTotal,
              currency: 'INR',
              status: 'PENDING',
            },
          ],
          { session }
        );

        cart.items = [];
        await cart.save({ session });
      }

      return createdOrder;
    });

    if (paymentMethod === 'COD') {
      await notifyUser({
        userId: req.user._id,
        email: req.user.email,
        name: req.user.name,
        type: 'ORDER_CONFIRMED',
        title: `Order Confirmed — ${order.orderNumber}`,
        message: `Your Cash on Delivery order ${order.orderNumber} ($${order.finalTotal.toFixed(
          2
        )}) has been confirmed and is being prepared.`,
        orderId: order._id,
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/orders/validate-coupon
 */
export const validateCoupon = async (req, res, next) => {
  try {
    const { couponCode = '' } = req.body || {};
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      res.status(400);
      return next(new Error('Cart is empty.'));
    }

    const subtotal = cart.items.reduce((sum, item) => {
      if (!item.product) return sum;
      return sum + getEffectiveProductPrice(item.product) * item.quantity;
    }, 0);

    const result = calculateCouponDiscount(couponCode, Number(subtotal.toFixed(2)));
    if (result.error) {
      res.status(400);
      return next(new Error(result.error));
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/my-orders
 */
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: orders });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/:id
 */
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id }
      : { orderNumber: id };

    const order = await Order.findOne(query).lean();
    if (!order) {
      res.status(404);
      return next(new Error('Order not found.'));
    }

    const isOwner = order.user.toString() === req.user._id.toString();
    const isAdmin = ADMIN_ROLES.has((req.user.role || '').toUpperCase());
    if (!isOwner && !isAdmin) {
      res.status(403);
      return next(new Error('Forbidden. You cannot view this order.'));
    }

    const payment = await Payment.findOne({ order: order._id }).sort({ createdAt: -1 }).lean();

    res.json({
      success: true,
      data: {
        ...order,
        payment: payment || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/orders/:id/cancel
 * Cancel an eligible order and restore stock atomically.
 */
export const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid order ID.'));
    }

    const updatedOrder = await runWithOptionalTransaction(async (session) => {
      const order = await Order.findById(id).session(session);
      if (!order) {
        const err = new Error('Order not found.');
        err.statusCode = 404;
        throw err;
      }

      if (
        order.user.toString() !== req.user._id.toString() &&
        !ADMIN_ROLES.has((req.user.role || '').toUpperCase())
      ) {
        const err = new Error('Forbidden. You cannot cancel this order.');
        err.statusCode = 403;
        throw err;
      }

      if (!['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.orderStatus)) {
        const err = new Error(`Order in "${order.orderStatus}" status cannot be cancelled.`);
        err.statusCode = 400;
        throw err;
      }

      await restoreStockForOrder(order, session);
      order.orderStatus = 'CANCELLED';
      if (order.paymentStatus === 'PAID') {
        order.paymentStatus = 'REFUNDED';
      }
      order.statusHistory.push({
        status: 'CANCELLED',
        note: req.body?.reason ? String(req.body.reason).trim() : 'Cancelled by customer',
        updatedAt: new Date(),
      });
      await order.save({ session });
      return order;
    });

    await notifyUser({
      userId: req.user._id,
      email: req.user.email,
      name: req.user.name,
      type: 'ORDER_CANCELLED',
      title: `Order Cancelled — ${updatedOrder.orderNumber}`,
      message: `Your order ${updatedOrder.orderNumber} has been cancelled.`,
      orderId: updatedOrder._id,
    }).catch(() => {});

    res.json({ success: true, data: updatedOrder });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/orders/:id/return
 * Customer requests a return on a DELIVERED order.
 */
export const requestOrderReturn = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = '' } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid order ID.'));
    }

    const order = await Order.findById(id);
    if (!order || order.user.toString() !== req.user._id.toString()) {
      res.status(404);
      return next(new Error('Order not found.'));
    }

    if (order.orderStatus !== 'DELIVERED') {
      res.status(400);
      return next(new Error('Only delivered orders are eligible for return requests.'));
    }

    order.returnRequest = {
      status: 'REQUESTED',
      reason: String(reason || 'Customer requested return').trim(),
      requestedAt: new Date(),
    };
    await order.save();

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};
