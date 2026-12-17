import { useState } from 'react';
import { User, Mail, Phone, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';

const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const PASSWORD_STRENGTH_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export default function RegisterForm({ onSubmit, submitting }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      setError('All fields are required.');
      return;
    }

    if (!INDIAN_PHONE_REGEX.test(form.phone.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6-9.');
      return;
    }

    if (!PASSWORD_STRENGTH_REGEX.test(form.password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      await onSubmit({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    }
  };

  const passwordStrong = PASSWORD_STRENGTH_REGEX.test(form.password);

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="mb-1.5 block text-xs font-medium text-neutral-700">Full Name</label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            name="name"
            required
            value={form.name}
            onChange={handleChange}
            placeholder="Alex Morgan"
            className="h-11 w-full rounded-xl border border-neutral-200 pl-10 pr-4 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-neutral-700">Email Address</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="alex@example.com"
            className="h-11 w-full rounded-xl border border-neutral-200 pl-10 pr-4 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-neutral-700">
          Mobile Number (10-digit)
        </label>
        <div className="relative">
          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="tel"
            name="phone"
            required
            maxLength={10}
            value={form.phone}
            onChange={handleChange}
            placeholder="9876543210"
            className="h-11 w-full rounded-xl border border-neutral-200 pl-10 pr-4 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-neutral-700">Password</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type={showPassword ? 'text' : 'password'}
            name="password"
            required
            value={form.password}
            onChange={handleChange}
            placeholder="Min 8 chars, letters & numbers"
            className="h-11 w-full rounded-xl border border-neutral-200 pl-10 pr-10 text-sm focus:border-neutral-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        {form.password && (
          <p
            className={`mt-1 text-[11px] ${
              passwordStrong ? 'text-emerald-600' : 'text-amber-600'
            }`}
          >
            {passwordStrong
              ? 'Strong password'
              : 'Use at least 8 characters with letters and numbers'}
          </p>
        )}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-neutral-700">
          Confirm Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type={showPassword ? 'text' : 'password'}
            name="confirmPassword"
            required
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="Re-enter password"
            className="h-11 w-full rounded-xl border border-neutral-200 pl-10 pr-4 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-2 w-full rounded-full bg-neutral-900 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Creating account...' : 'Create Account'}
      </button>
    </form>
  );
}
