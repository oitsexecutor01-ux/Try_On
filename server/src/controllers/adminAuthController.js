import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ADMIN_ROLES, getJwtSecret } from '../middleware/authMiddleware.js';

/**
 * POST /api/admin/login
 * Issues a signed admin/staff JWT. Supports both env-configured SUPER_ADMIN
 * and MongoDB staff accounts (PRODUCT_MANAGER, ORDER_MANAGER, SUPPORT_STAFF, SUPER_ADMIN).
 */
export const adminLogin = async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body || {};
    const normalizedEmail = email.trim().toLowerCase();

    const expectedEmail = (process.env.ADMIN_EMAIL || 'admin@tryon.com').trim().toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD || 'admin123';

    if (normalizedEmail === expectedEmail && password === expectedPassword) {
      const token = jwt.sign(
        {
          id: 'admin',
          email: expectedEmail,
          role: 'SUPER_ADMIN',
        },
        getJwtSecret(),
        { expiresIn: '7d' }
      );

      return res.json({
        success: true,
        token,
        admin: {
          id: 'admin',
          name: 'Super Admin',
          email: expectedEmail,
          role: 'SUPER_ADMIN',
        },
      });
    }

    const dbUser = await User.findOne({ email: normalizedEmail }).select('+password');
    if (
      dbUser &&
      ADMIN_ROLES.has((dbUser.role || '').toUpperCase()) &&
      (await dbUser.comparePassword(password))
    ) {
      const role = dbUser.role.toUpperCase();
      const token = jwt.sign(
        {
          id: dbUser._id.toString(),
          email: dbUser.email,
          role,
        },
        getJwtSecret(),
        { expiresIn: '7d' }
      );

      return res.json({
        success: true,
        token,
        admin: {
          id: dbUser._id,
          name: dbUser.name,
          email: dbUser.email,
          role,
        },
      });
    }

    res.status(401);
    return next(new Error('Invalid admin email or password.'));
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/me
 * Verify current admin/staff session token.
 */
export const getAdminSession = (req, res) => {
  res.json({
    success: true,
    admin: req.admin,
  });
};
