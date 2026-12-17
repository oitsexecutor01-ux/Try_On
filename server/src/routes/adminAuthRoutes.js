import { Router } from 'express';
import { adminLogin, getAdminSession } from '../controllers/adminAuthController.js';
import {
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
  handleReturnRequestAdmin,
  downloadOrderInvoice,
  getAdminAnalytics,
  getAllUsersAdmin,
  updateUserRoleAdmin,
} from '../controllers/adminOrderController.js';
import { requireAdmin, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', adminLogin);
router.get('/me', requireAdmin, getAdminSession);

// Analytics
router.get(
  '/analytics',
  requireAdmin,
  authorizeRoles('PRODUCT_MANAGER', 'ORDER_MANAGER', 'SUPPORT_STAFF'),
  getAdminAnalytics
);

// Orders management
router.get(
  '/orders',
  requireAdmin,
  authorizeRoles('ORDER_MANAGER', 'SUPPORT_STAFF'),
  getAllOrdersAdmin
);
router.patch(
  '/orders/:id/status',
  requireAdmin,
  authorizeRoles('ORDER_MANAGER'),
  updateOrderStatusAdmin
);
router.patch(
  '/orders/:id/return',
  requireAdmin,
  authorizeRoles('ORDER_MANAGER', 'SUPPORT_STAFF'),
  handleReturnRequestAdmin
);
router.get(
  '/orders/:id/invoice',
  requireAdmin,
  authorizeRoles('ORDER_MANAGER', 'SUPPORT_STAFF'),
  downloadOrderInvoice
);

// Users & RBAC management (SUPER_ADMIN only)
router.get('/users', requireAdmin, authorizeRoles('SUPPORT_STAFF'), getAllUsersAdmin);
router.patch('/users/:id/role', requireAdmin, authorizeRoles('SUPER_ADMIN'), updateUserRoleAdmin);

export default router;
