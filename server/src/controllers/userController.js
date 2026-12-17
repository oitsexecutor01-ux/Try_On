import User, { INDIAN_PHONE_REGEX, INDIAN_PINCODE_REGEX } from '../models/User.js';
import { PASSWORD_STRENGTH_REGEX } from './authController.js';
import { uploadProductImageBuffer, deleteImage } from '../services/cloudinaryService.js';

const validateAddressPayload = (body) => {
  const errors = [];
  const {
    fullName = '',
    phone = '',
    houseNumber = '',
    street = '',
    addressLine1 = '',
    city = '',
    state = '',
    pincode = '',
    addressType = 'Home',
  } = body || {};

  if (!fullName.trim()) errors.push('Recipient full name is required');
  if (!INDIAN_PHONE_REGEX.test(String(phone).trim())) {
    errors.push('Valid 10-digit Indian mobile number is required');
  }
  if (!addressLine1.trim() && !(houseNumber.trim() || street.trim())) {
    errors.push('House number / street or Address Line 1 is required');
  }
  if (!city.trim()) errors.push('City is required');
  if (!state.trim()) errors.push('State is required');
  if (!INDIAN_PINCODE_REGEX.test(String(pincode).trim())) {
    errors.push('Valid 6-digit Indian PIN code is required');
  }
  if (!['Home', 'Office', 'Other'].includes(addressType)) {
    errors.push('Address type must be Home, Office, or Other');
  }

  return errors;
};

const normalizeAddressFields = (body) => {
  const houseNumber = body.houseNumber ? String(body.houseNumber).trim() : '';
  const street = body.street ? String(body.street).trim() : '';
  const composedLine1 = [houseNumber, street].filter(Boolean).join(', ');
  const addressLine1 = body.addressLine1 ? String(body.addressLine1).trim() : composedLine1;

  return {
    fullName: String(body.fullName).trim(),
    phone: String(body.phone).trim(),
    houseNumber,
    street,
    addressLine1,
    addressLine2: body.addressLine2 ? String(body.addressLine2).trim() : '',
    city: String(body.city).trim(),
    district: body.district ? String(body.district).trim() : '',
    state: String(body.state).trim(),
    pincode: String(body.pincode).trim(),
    landmark: body.landmark ? String(body.landmark).trim() : '',
    country: body.country ? String(body.country).trim() : 'India',
    addressType: body.addressType || 'Home',
  };
};

/**
 * GET /api/users/profile
 */
export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password').lean();
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/users/profile
 */
export const updateProfile = async (req, res, next) => {
  let uploadedAvatar = null;

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    const { name, phone } = req.body || {};

    if (name !== undefined) {
      if (!String(name).trim()) {
        res.status(400);
        return next(new Error('Full name cannot be empty.'));
      }
      user.name = String(name).trim();
    }

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (cleanPhone && !INDIAN_PHONE_REGEX.test(cleanPhone)) {
        res.status(400);
        return next(new Error('Please enter a valid 10-digit Indian mobile number.'));
      }
      user.phone = cleanPhone;
    }

    const oldPublicId = user.profileImage?.publicId;

    if (req.file) {
      uploadedAvatar = await uploadProductImageBuffer(req.file.buffer, req.file, {
        folder: 'tryon/avatars',
      });
      user.profileImage = {
        url: uploadedAvatar.url,
        publicId: uploadedAvatar.publicId,
      };
    }

    await user.save();

    if (uploadedAvatar && oldPublicId) {
      await deleteImage(oldPublicId).catch(() => {});
    }

    const sanitized = await User.findById(user._id).select('-password').lean();
    res.json({ success: true, data: sanitized });
  } catch (error) {
    if (uploadedAvatar?.publicId) {
      await deleteImage(uploadedAvatar.publicId).catch(() => {});
    }
    next(error);
  }
};

/**
 * PATCH /api/users/change-password
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword = '', newPassword = '', confirmPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      res.status(400);
      return next(new Error('Current password and new password are required.'));
    }

    if (!PASSWORD_STRENGTH_REGEX.test(newPassword)) {
      res.status(400);
      return next(
        new Error('New password must be at least 8 characters and include both letters and numbers.')
      );
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      res.status(400);
      return next(new Error('New passwords do not match.'));
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(401);
      return next(new Error('Current password is incorrect.'));
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/addresses
 */
export const getAddresses = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('addresses').lean();
    res.json({ success: true, data: user?.addresses || [] });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users/addresses
 */
export const addAddress = async (req, res, next) => {
  try {
    const errors = validateAddressPayload(req.body);
    if (errors.length > 0) {
      res.status(400);
      return next(new Error(errors.join('. ')));
    }

    const user = await User.findById(req.user._id);
    const shouldBeDefault = Boolean(req.body.isDefault) || user.addresses.length === 0;

    if (shouldBeDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    user.addresses.push({
      ...normalizeAddressFields(req.body),
      isDefault: shouldBeDefault,
    });

    await user.save();
    res.status(201).json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/users/addresses/:id
 */
export const updateAddress = async (req, res, next) => {
  try {
    const errors = validateAddressPayload(req.body);
    if (errors.length > 0) {
      res.status(400);
      return next(new Error(errors.join('. ')));
    }

    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.id);
    if (!address) {
      res.status(404);
      return next(new Error('Address not found.'));
    }

    const makeDefault = Boolean(req.body.isDefault);
    if (makeDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    const normalized = normalizeAddressFields(req.body);
    Object.assign(address, normalized);
    if (makeDefault) {
      address.isDefault = true;
    }

    await user.save();
    res.json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/users/addresses/:id
 */
export const deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.id);
    if (!address) {
      res.status(404);
      return next(new Error('Address not found.'));
    }

    const wasDefault = address.isDefault;
    address.deleteOne();

    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    res.json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/users/addresses/:id/default
 */
export const setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const target = user.addresses.id(req.params.id);
    if (!target) {
      res.status(404);
      return next(new Error('Address not found.'));
    }

    user.addresses.forEach((addr) => {
      addr.isDefault = addr._id.toString() === req.params.id;
    });

    await user.save();
    res.json({ success: true, data: user.addresses });
  } catch (error) {
    next(error);
  }
};
