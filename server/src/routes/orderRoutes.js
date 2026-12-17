import { Router } from 'express';
import {
  checkoutOrder,
  validateCoupon,
  getMyOrders,
  getOrderById,
  cancelOrder,
  requestOrderReturn,
} from '../controllers/orderController.js';
import { downloadOrderInvoice } from '../controllers/adminOrderController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/checkout', checkoutOrder);
router.post('/validate-coupon', validateCoupon);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);
router.get('/:id/invoice', downloadOrderInvoice);
router.post('/:id/cancel', cancelOrder);
router.post('/:id/return', requestOrderReturn);

export default router;
