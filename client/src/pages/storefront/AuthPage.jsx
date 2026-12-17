import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoginForm from '../../components/auth/LoginForm';
import RegisterForm from '../../components/auth/RegisterForm';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || '/shop';

  const handleLogin = async (credentials) => {
    setSubmitting(true);
    try {
      const res = await login(credentials);
      showToast('Signed in! Your cart and wishlist are synced.');
      const role = (res.user?.role || '').toUpperCase();
      navigate(role === 'ADMIN' && !location.state?.from ? '/admin' : redirectTo, {
        replace: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (payload) => {
    setSubmitting(true);
    try {
      await register(payload);
      showToast('Account created! Welcome to TRYON.');
      navigate(redirectTo, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-xs">
        {/* Toggle */}
        <div className="grid grid-cols-2 rounded-full bg-neutral-100 p-1">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-full py-2 text-xs font-semibold transition ${
              mode === 'login' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-full py-2 text-xs font-semibold transition ${
              mode === 'register' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="mt-6 mb-6 text-center">
          <h1 className="font-display text-2xl font-bold text-neutral-900">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            {mode === 'login'
              ? 'Sign in to access your profile, addresses, cart, and wishlist.'
              : 'Join TRYON to manage delivery addresses and sync your cart.'}
          </p>
        </div>

        {mode === 'login' ? (
          <LoginForm onSubmit={handleLogin} submitting={submitting} />
        ) : (
          <RegisterForm onSubmit={handleRegister} submitting={submitting} />
        )}
      </div>
    </div>
  );
}
