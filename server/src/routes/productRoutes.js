import { Router } from 'express';
import {
  createProduct,
  getProducts,
  compareProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
} from '../controllers/productController.js';
import { requireAdmin, authorizeRoles } from '../middleware/authMiddleware.js';
import { uploadProductImagesMiddleware } from '../middleware/uploadMiddleware.js';

const router = Router();

// Public storefront & shared read routes
router.get('/', getProducts);
router.get('/compare', compareProducts);
router.get('/:id', getProductById);

// Admin-protected product management routes (SUPER_ADMIN / PRODUCT_MANAGER)
router.post('/', requireAdmin, authorizeRoles('PRODUCT_MANAGER'), uploadProductImagesMiddleware, createProduct);
router.put('/:id', requireAdmin, authorizeRoles('PRODUCT_MANAGER'), uploadProductImagesMiddleware, updateProduct);
router.delete('/:id', requireAdmin, authorizeRoles('PRODUCT_MANAGER'), deleteProduct);
router.patch('/:id/status', requireAdmin, authorizeRoles('PRODUCT_MANAGER'), toggleProductStatus);

export default router;
