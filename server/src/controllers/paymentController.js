import crypto from 'crypto';
import Razorpay from 'razorpay';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Cart from '../models/Cart.js';
import { deductStockAtomically, runWithOptionalTransaction } from './orderController.js';
import { notifyUser } from '../services/notificationService.js';

const getRazorpayClient = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

/**
 * POST /api/payments/create-order
 * Creates a Razorpay order for an unpaid Order (idempotent).
 */
export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      res.status(400);
      return next(new Error('Valid orderId is required.'));
    }

    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404);
      return next(new Error('Order not found.'));
    }

    if (order.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Forbidden. You cannot pay for another user order.'));
    }

    if (order.paymentStatus === 'PAID') {
      res.status(400);
      return next(new Error('This order has already been paid.'));
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      res.status(503);
      return next(
        new Error(
          'Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.'
        )
      );
    }

    // Reuse existing Razorpay order if already created for this unpaid order
    if (order.razorpayOrderId) {
      return res.json({
        success: true,
        data: {
          orderId: order._id,
          orderNumber: order.orderNumber,
          razorpayOrderId: order.razorpayOrderId,
          amount: Math.round(order.finalTotal * 100),
          currency: 'INR',
          keyId: process.env.RAZORPAY_KEY_ID,
        },
      });
    }

    const amountInPaise = Math.round(order.finalTotal * 100);
    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: {
        orderId: order._id.toString(),
        userId: req.user._id.toString(),
      },
    });

    order.razorpayOrderId = rzpOrder.id;
    await order.save();

    await Payment.create({
      order: order._id,
      user: req.user._id,
      method: 'RAZORPAY',
      amount: order.finalTotal,
      currency: 'INR',
      status: 'CREATED',
      razorpayOrderId: rzpOrder.id,
    });

    res.json({
      success: true,
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        razorpayOrderId: rzpOrder.id,
        amount: amountInPaise,
        currency: 'INR',
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/verify
 * Verifies Razorpay HMAC-SHA256 signature on backend, deducts stock once, and marks order PAID.
 */
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const {
      orderId,
      razorpay_order_id = '',
      razorpay_payment_id = '',
      razorpay_signature = '',
    } = req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(orderId) ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      res.status(400);
      return next(new Error('Missing payment verification parameters.'));
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      res.status(503);
      return next(new Error('Razorpay secret key is not configured on the server.'));
    }

    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404);
      return next(new Error('Order not found.'));
    }

    if (order.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Forbidden.'));
    }

    // Idempotency: prevent duplicate verification/stock deduction
    if (order.paymentStatus === 'PAID') {
      return res.json({ success: true, data: order, idempotent: true });
    }

    if (order.razorpayOrderId && order.razorpayOrderId !== razorpay_order_id) {
      res.status(400);
      return next(new Error('Razorpay order ID mismatch.'));
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuffer = Buffer.from(razorpay_signature, 'utf8');
    const expBuffer = Buffer.from(expectedSignature, 'utf8');
    const isValidSignature =
      sigBuffer.length === expBuffer.length && crypto.timingSafeEqual(sigBuffer, expBuffer);

    if (!isValidSignature) {
      order.paymentStatus = 'FAILED';
      await order.save();
      await Payment.findOneAndUpdate(
        { order: order._id, razorpayOrderId: razorpay_order_id },
        { status: 'FAILED', failureReason: 'Invalid Razorpay signature' }
      );
      res.status(400);
      return next(new Error('Payment signature verification failed.'));
    }

    const updatedOrder = await runWithOptionalTransaction(async (session) => {
      const targetOrder = await Order.findById(order._id).session(session);
      if (targetOrder.paymentStatus === 'PAID') {
        return targetOrder;
      }

      if (!targetOrder.stockDeducted) {
        await deductStockAtomically(targetOrder.items, session);
        targetOrder.stockDeducted = true;
      }

      targetOrder.paymentStatus = 'PAID';
      targetOrder.orderStatus = 'CONFIRMED';
      targetOrder.razorpayOrderId = razorpay_order_id;
      targetOrder.razorpayPaymentId = razorpay_payment_id;
      targetOrder.statusHistory.push({
        status: 'CONFIRMED',
        note: 'Payment verified via Razorpay',
        updatedAt: new Date(),
      });
      await targetOrder.save({ session });

      await Payment.findOneAndUpdate(
        { order: targetOrder._id, razorpayOrderId: razorpay_order_id },
        {
          status: 'PAID',
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
        },
        { upsert: true, session }
      );

      await Cart.updateOne(
        { user: req.user._id },
        { $set: { items: [] } },
        { session }
      );

      return targetOrder;
    });

    await notifyUser({
      userId: req.user._id,
      email: req.user.email,
      name: req.user.name,
      type: 'PAYMENT_CONFIRMED',
      title: `Payment Received — ${updatedOrder.orderNumber}`,
      message: `We received your Razorpay payment ($${updatedOrder.finalTotal.toFixed(
        2
      )}) for order ${updatedOrder.orderNumber}. Your order is now confirmed!`,
      orderId: updatedOrder._id,
    }).catch(() => {});

    res.json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/failure
 * Records payment failure or cancellation.
 */
export const recordPaymentFailure = async (req, res, next) => {
  try {
    const { orderId, reason = 'Payment cancelled or failed' } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      res.status(400);
      return next(new Error('Valid orderId is required.'));
    }

    const order = await Order.findById(orderId);
    if (!order || order.user.toString() !== req.user._id.toString()) {
      res.status(404);
      return next(new Error('Order not found.'));
    }

    if (order.paymentStatus !== 'PAID') {
      order.paymentStatus = 'FAILED';
      await order.save();
      await Payment.findOneAndUpdate(
        { order: order._id },
        { status: 'FAILED', failureReason: String(reason).slice(0, 300) },
        { sort: { createdAt: -1 } }
      );
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};
