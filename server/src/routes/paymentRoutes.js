import { Router } from 'express';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordPaymentFailure,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/create-order', createRazorpayOrder);
router.post('/verify', verifyRazorpayPayment);
router.post('/failure', recordPaymentFailure);

export default router;
