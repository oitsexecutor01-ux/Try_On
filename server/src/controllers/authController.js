import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User, { INDIAN_PHONE_REGEX } from '../models/User.js';
import {
  USER_COOKIE_NAME,
  getCookieOptions,
  getJwtSecret,
} from '../middleware/authMiddleware.js';
import { sendPasswordResetEmail } from '../services/emailService.js';

export const PASSWORD_STRENGTH_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

const sanitizeUser = (userDoc) => ({
  _id: userDoc._id,
  name: userDoc.name,
  email: userDoc.email,
  phone: userDoc.phone || '',
  role: (userDoc.role || 'CUSTOMER').toUpperCase(),
  profileImage: userDoc.profileImage || { url: '', publicId: '' },
  addresses: userDoc.addresses || [],
  isVerified: Boolean(userDoc.isVerified),
  createdAt: userDoc.createdAt,
  updatedAt: userDoc.updatedAt,
});

const signUserToken = (user, rememberMe = true) =>
  jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: (user.role || 'CUSTOMER').toUpperCase(),
    },
    getJwtSecret(),
    { expiresIn: rememberMe ? '7d' : '1d' }
  );

/**
 * POST /api/auth/register
 */
export const registerUser = async (req, res, next) => {
  try {
    const {
      name = '',
      email = '',
      phone = '',
      password = '',
      confirmPassword,
    } = req.body || {};

    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      res.status(400);
      return next(new Error('Full name, email, mobile number, and password are required.'));
    }

    const cleanPhone = phone.trim();
    if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
      res.status(400);
      return next(new Error('Please enter a valid 10-digit Indian mobile number.'));
    }

    if (!PASSWORD_STRENGTH_REGEX.test(password)) {
      res.status(400);
      return next(
        new Error('Password must be at least 8 characters and include both letters and numbers.')
      );
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      res.status(400);
      return next(new Error('Passwords do not match.'));
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.exists({ email: normalizedEmail });
    if (existing) {
      res.status(409);
      return next(new Error('An account with this email already exists.'));
    }

    // Always force CUSTOMER role on public registration
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: cleanPhone,
      password,
      role: 'CUSTOMER',
    });

    const token = signUserToken(user, true);
    res.cookie(USER_COOKIE_NAME, token, getCookieOptions(true));

    res.status(201).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 */
export const loginUser = async (req, res, next) => {
  try {
    const { email = '', password = '', rememberMe = true } = req.body || {};

    if (!email.trim() || !password) {
      res.status(400);
      return next(new Error('Email and password are required.'));
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      res.status(401);
      return next(new Error('Invalid email or password.'));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401);
      return next(new Error('Invalid email or password.'));
    }

    const token = signUserToken(user, Boolean(rememberMe));
    res.cookie(USER_COOKIE_NAME, token, getCookieOptions(Boolean(rememberMe)));

    res.json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/logout
 */
export const logoutUser = (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie(USER_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });

  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * GET /api/auth/me
 */
export const getCurrentUser = (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};

/**
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email = '' } = req.body || {};
    if (!email.trim()) {
      res.status(400);
      return next(new Error('Please provide your registered email address.'));
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
      await user.save({ validateBeforeSave: false });

      const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
      const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

      try {
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl,
        });
      } catch {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save({ validateBeforeSave: false });
        res.status(500);
        return next(new Error('Unable to send password reset email. Please try again later.'));
      }
    }

    // Generic response to prevent email enumeration and never expose reset tokens
    res.json({
      success: true,
      message: 'If an account with that email exists, a password reset link has been sent.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/reset-password
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token = '', password = '', confirmPassword } = req.body || {};

    if (!token.trim() || !password) {
      res.status(400);
      return next(new Error('Reset token and new password are required.'));
    }

    if (!PASSWORD_STRENGTH_REGEX.test(password)) {
      res.status(400);
      return next(
        new Error('Password must be at least 8 characters and include both letters and numbers.')
      );
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      res.status(400);
      return next(new Error('Passwords do not match.'));
    }

    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      res.status(400);
      return next(new Error('Password reset link is invalid or has expired.'));
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password has been reset successfully. Please sign in.',
    });
  } catch (error) {
    next(error);
  }
};
