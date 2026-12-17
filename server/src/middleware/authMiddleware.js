import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const USER_COOKIE_NAME = 'tryon_token';

export const ADMIN_ROLES = new Set([
  'ADMIN',
  'SUPER_ADMIN',
  'PRODUCT_MANAGER',
  'ORDER_MANAGER',
  'SUPPORT_STAFF',
]);

export const getJwtSecret = () =>
  process.env.JWT_SECRET || 'tryon_dev_jwt_secret_change_in_production';

export const getCookieOptions = (rememberMe = true) => {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAge = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;

  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge,
    path: '/',
  };
};

const extractToken = (req) => {
  if (req.cookies?.[USER_COOKIE_NAME]) {
    return req.cookies[USER_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
};

/**
 * Middleware that ensures the caller is an authenticated user (via HTTP-only cookie or Bearer token).
 */
export const requireAuth = async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    res.status(401);
    return next(new Error('Authentication required. Please sign in.'));
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id).select('-password').lean();
    if (!user) {
      res.status(401);
      return next(new Error('User account no longer exists.'));
    }
    req.user = {
      ...user,
      role: (user.role || 'CUSTOMER').toUpperCase(),
    };
    return next();
  } catch {
    res.status(401);
    return next(new Error('Invalid or expired session. Please sign in again.'));
  }
};

/**
 * Role-based authorization middleware.
 * SUPER_ADMIN and legacy ADMIN have access to all protected admin resources.
 */
export const authorizeRoles = (...allowedRoles) => {
  const normalized = new Set(allowedRoles.map((r) => r.toUpperCase()));
  return (req, res, next) => {
    const actor = req.admin || req.user;
    const role = (actor?.role || '').toUpperCase();

    if (role === 'SUPER_ADMIN' || role === 'ADMIN' || normalized.has(role)) {
      return next();
    }

    res.status(403);
    return next(new Error('Forbidden. You do not have permission to access this resource.'));
  };
};

/**
 * Middleware that ensures the caller is an authenticated admin/staff member.
 */
export const requireAdmin = async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    res.status(401);
    return next(new Error('Authentication required. Please sign in as an admin.'));
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const role = (decoded?.role || '').toUpperCase();

    if (!ADMIN_ROLES.has(role)) {
      res.status(403);
      return next(new Error('Forbidden. Admin or staff privileges are required.'));
    }

    if (decoded.id && decoded.id !== 'admin') {
      const user = await User.findById(decoded.id).select('-password').lean();
      if (!user || !ADMIN_ROLES.has((user.role || '').toUpperCase())) {
        res.status(403);
        return next(new Error('Forbidden. Admin or staff privileges are required.'));
      }
      req.admin = { ...user, role: user.role.toUpperCase() };
    } else {
      req.admin = { ...decoded, role };
    }

    return next();
  } catch {
    res.status(401);
    return next(new Error('Invalid or expired admin token. Please sign in again.'));
  }
};
