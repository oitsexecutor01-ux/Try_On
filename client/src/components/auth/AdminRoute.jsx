import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import AdminAuthGate from '../admin/AdminAuthGate';
import { ADMIN_TOKEN_KEY, getAdminSession } from '../../services/api';

export default function AdminRoute({ children }) {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminUser, setAdminUser] = useState(null);

  useEffect(() => {
    const verifyAdmin = async () => {
      try {
        const res = await getAdminSession();
        setAdminUser(res.admin);
      } catch {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        setAdminUser(null);
      } finally {
        setCheckingAuth(false);
      }
    };

    verifyAdmin();
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-neutral-50 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Verifying admin privileges...
      </div>
    );
  }

  if (!adminUser) {
    return <AdminAuthGate onAuthenticated={(admin) => setAdminUser(admin)} />;
  }

  return typeof children === 'function' ? children({ adminUser, handleSignOut }) : children;
}
