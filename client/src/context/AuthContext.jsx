import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  USER_TOKEN_KEY,
  getCurrentCustomer,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) {
      setLoading(false);
      return;
    }

    const loadSession = async () => {
      try {
        const res = await getCurrentCustomer();
        setUser(res.user);
      } catch {
        localStorage.removeItem(USER_TOKEN_KEY);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await loginCustomer(credentials);
    setUser(res.user);
    return res;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await registerCustomer(payload);
    setUser(res.user);
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutCustomer();
    } catch {
      // Clear local state regardless
    }
    localStorage.removeItem(USER_TOKEN_KEY);
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: (user?.role || '').toUpperCase() === 'ADMIN',
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
