import mongoose from 'mongoose';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { restoreStockForOrder, runWithOptionalTransaction } from './orderController.js';
import { notifyUser } from '../services/notificationService.js';
import { streamOrderInvoicePdf } from '../services/invoiceService.js';

/**
 * GET /api/admin/orders
 */
export const getAllOrdersAdmin = async (req, res, next) => {
  try {
    const {
      search = '',
      orderStatus = '',
      paymentStatus = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 15,
    } = req.query;

    const filter = {};

    if (orderStatus && orderStatus !== 'ALL') {
      filter.orderStatus = orderStatus;
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      filter.paymentStatus = paymentStatus;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (search && search.trim()) {
      const trimmed = search.trim();
      const regex = new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const orClauses = [
        { orderNumber: regex },
        { 'shippingAddress.fullName': regex },
        { 'shippingAddress.phone': regex },
      ];
      if (mongoose.Types.ObjectId.isValid(trimmed)) {
        orClauses.push({ _id: trimmed });
      }
      filter.$or = orClauses;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: orders,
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
 * PATCH /api/admin/orders/:id/status
 */
export const updateOrderStatusAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderStatus, note = '' } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid order ID.'));
    }

    if (!ORDER_STATUSES.includes(orderStatus)) {
      res.status(400);
      return next(new Error(`Invalid order status. Allowed: ${ORDER_STATUSES.join(', ')}`));
    }

    const updatedOrder = await runWithOptionalTransaction(async (session) => {
      const order = await Order.findById(id).session(session);
      if (!order) {
        const err = new Error('Order not found.');
        err.statusCode = 404;
        throw err;
      }

      if (orderStatus === 'CANCELLED' && order.orderStatus !== 'CANCELLED') {
        await restoreStockForOrder(order, session);
        if (order.paymentStatus === 'PAID') {
          order.paymentStatus = 'REFUNDED';
        }
      }

      // COD payment collected on delivery
      if (orderStatus === 'DELIVERED' && order.paymentMethod === 'COD') {
        order.paymentStatus = 'PAID';
        await Payment.updateMany(
          { order: order._id },
          { $set: { status: 'PAID' } },
          { session }
        );
      }

      order.orderStatus = orderStatus;
      order.statusHistory.push({
        status: orderStatus,
        note: note ? String(note).trim() : `Status updated to ${orderStatus}`,
        updatedAt: new Date(),
      });

      await order.save({ session });
      return order;
    });

    // Dispatch customer notification
    const notifMap = {
      CONFIRMED: { type: 'ORDER_CONFIRMED', title: `Order Confirmed — ${updatedOrder.orderNumber}` },
      SHIPPED: { type: 'ORDER_SHIPPED', title: `Order Shipped — ${updatedOrder.orderNumber}` },
      OUT_FOR_DELIVERY: {
        type: 'ORDER_SHIPPED',
        title: `Out for Delivery — ${updatedOrder.orderNumber}`,
      },
      DELIVERED: { type: 'ORDER_DELIVERED', title: `Order Delivered — ${updatedOrder.orderNumber}` },
      CANCELLED: { type: 'ORDER_CANCELLED', title: `Order Cancelled — ${updatedOrder.orderNumber}` },
    };

    const meta = notifMap[orderStatus];
    if (meta) {
      await notifyUser({
        userId: updatedOrder.user,
        type: meta.type,
        title: meta.title,
        message: `Your order ${updatedOrder.orderNumber} status is now ${orderStatus.replace(/_/g, ' ')}.`,
        orderId: updatedOrder._id,
      }).catch(() => {});
    }

    res.json({ success: true, data: updatedOrder });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/orders/:id/return
 */
export const handleReturnRequestAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      return next(new Error('Invalid order ID.'));
    }

    if (!['APPROVED', 'REJECTED', 'COMPLETED'].includes(status)) {
      res.status(400);
      return next(new Error('Return status must be APPROVED, REJECTED, or COMPLETED.'));
    }

    const updatedOrder = await runWithOptionalTransaction(async (session) => {
      const order = await Order.findById(id).session(session);
      if (!order) {
        const err = new Error('Order not found.');
        err.statusCode = 404;
        throw err;
      }

      order.returnRequest.status = status;
      if (status === 'COMPLETED') {
        await restoreStockForOrder(order, session);
        if (order.paymentStatus === 'PAID') {
          order.paymentStatus = 'REFUNDED';
        }
      }

      await order.save({ session });
      return order;
    });

    await notifyUser({
      userId: updatedOrder.user,
      type: 'RETURN_UPDATE',
      title: `Return Request ${status} — ${updatedOrder.orderNumber}`,
      message: `Your return request for order ${updatedOrder.orderNumber} has been marked as ${status}.`,
      orderId: updatedOrder._id,
    }).catch(() => {});

    res.json({ success: true, data: updatedOrder });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/:id/invoice & GET /api/admin/orders/:id/invoice
 */
export const downloadOrderInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { orderNumber: id };
    const order = await Order.findOne(query).lean();

    if (!order) {
      res.status(404);
      return next(new Error('Order not found.'));
    }

    const actor = req.admin || req.user;
    const isAdminOrStaff =
      actor && ['ADMIN', 'SUPER_ADMIN', 'ORDER_MANAGER', 'SUPPORT_STAFF'].includes((actor.role || '').toUpperCase());
    const isOwner = req.user && order.user.toString() === req.user._id.toString();

    if (!isAdminOrStaff && !isOwner) {
      res.status(403);
      return next(new Error('Forbidden. You cannot download this invoice.'));
    }

    streamOrderInvoicePdf(order, res);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/analytics
 * Real-time MongoDB analytics for dashboard KPIs and charts.
 */
export const getAdminAnalytics = async (req, res, next) => {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      totalCustomers,
      totalProducts,
      revenueAgg,
      lowStockProducts,
      bestSellingProducts,
      monthlySalesAgg,
      categorySalesAgg,
      statusDistAgg,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ orderStatus: { $in: ['PENDING', 'CONFIRMED', 'PROCESSING'] } }),
      Order.countDocuments({ orderStatus: 'DELIVERED' }),
      Order.countDocuments({ orderStatus: 'CANCELLED' }),
      User.countDocuments({ role: 'CUSTOMER' }),
      Product.countDocuments(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'CANCELLED' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$finalTotal' } } },
      ]),
      Product.find({ isActive: true, stock: { $lte: 5 } })
        .select('name sku category stock regularPrice mainImage')
        .sort({ stock: 1 })
        .limit(8)
        .lean(),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'CANCELLED' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $first: '$items.name' },
            sku: { $first: '$items.sku' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.subtotal' },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo }, orderStatus: { $ne: 'CANCELLED' } } },
        {
          $group: {
            _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
            revenue: { $sum: '$finalTotal' },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'CANCELLED' } } },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'products',
            localField: 'items.product',
            foreignField: '_id',
            as: 'prod',
          },
        },
        {
          $group: {
            _id: { $ifNull: [{ $arrayElemAt: ['$prod.category', 0] }, 'Other'] },
            revenue: { $sum: '$items.subtotal' },
            units: { $sum: '$items.quantity' },
          },
        },
        { $sort: { revenue: -1 } },
      ]),
      Order.aggregate([
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    res.json({
      success: true,
      data: {
        summary: {
          totalRevenue: Number((revenueAgg[0]?.totalRevenue || 0).toFixed(2)),
          totalOrders,
          totalCustomers,
          totalProducts,
          pendingOrders,
          deliveredOrders,
          cancelledOrders,
        },
        lowStockProducts,
        bestSellingProducts,
        monthlySales: monthlySalesAgg.map((m) => ({
          month: `${monthNames[m._id.month - 1]} ${m._id.year}`,
          revenue: Number(m.revenue.toFixed(2)),
          orders: m.orders,
        })),
        categorySales: categorySalesAgg.map((c) => ({
          category: c._id,
          revenue: Number(c.revenue.toFixed(2)),
          units: c.units,
        })),
        orderStatusDistribution: statusDistAgg.map((s) => ({
          status: s._id,
          count: s.count,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/users
 */
export const getAllUsersAdmin = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('name email phone role createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/users/:id/role
 */
export const updateUserRoleAdmin = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      return next(new Error('Invalid user ID.'));
    }

    const { role } = req.body || {};
    const allowed = ['CUSTOMER', 'SUPER_ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'SUPPORT_STAFF'];
    if (!allowed.includes(role)) {
      res.status(400);
      return next(new Error(`Invalid role. Allowed: ${allowed.join(', ')}`));
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { role } },
      { returnDocument: 'after' }
    )
      .select('name email phone role createdAt')
      .lean();

    if (!updated) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};
