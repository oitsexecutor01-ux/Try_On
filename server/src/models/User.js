import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const addressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Recipient full name is required'],
      trim: true,
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      match: [INDIAN_PHONE_REGEX, 'Please provide a valid 10-digit Indian mobile number'],
    },
    houseNumber: {
      type: String,
      trim: true,
      default: '',
    },
    street: {
      type: String,
      trim: true,
      default: '',
    },
    addressLine1: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Address Line 1 cannot exceed 200 characters'],
    },
    addressLine2: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Address Line 2 cannot exceed 200 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    district: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'District cannot exceed 80 characters'],
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: [80, 'State cannot exceed 80 characters'],
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
      match: [INDIAN_PINCODE_REGEX, 'Please provide a valid 6-digit Indian PIN code'],
    },
    landmark: {
      type: String,
      trim: true,
      default: '',
    },
    country: {
      type: String,
      trim: true,
      default: 'India',
    },
    addressType: {
      type: String,
      enum: ['Home', 'Office', 'Other'],
      default: 'Home',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: function (val) {
          if (!val) return true;
          return INDIAN_PHONE_REGEX.test(val);
        },
        message: 'Please provide a valid 10-digit Indian mobile number',
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: [
        'CUSTOMER',
        'ADMIN',
        'SUPER_ADMIN',
        'PRODUCT_MANAGER',
        'ORDER_MANAGER',
        'SUPPORT_STAFF',
        'customer',
        'admin',
      ],
      default: 'CUSTOMER',
    },
    profileImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    addresses: {
      type: [addressSchema],
      default: [],
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function () {
  if (this.role) {
    this.role = this.role.toUpperCase();
  }
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
