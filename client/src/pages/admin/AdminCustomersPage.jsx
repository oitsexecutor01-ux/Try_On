import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, Shield } from 'lucide-react';
import { fetchAdminUsersApi, updateUserRoleApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const ROLES = ['CUSTOMER', 'SUPPORT_STAFF', 'ORDER_MANAGER', 'PRODUCT_MANAGER', 'SUPER_ADMIN'];

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetchAdminUsersApi();
        setUsers(res.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load users.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleRoleChange = async (userId, nextRole) => {
    setBusyId(userId);
    try {
      const res = await updateUserRoleApi(userId, nextRole);
      setUsers((prev) => prev.map((u) => (u._id === userId ? res.data : u)));
      showToast(`Role updated to ${nextRole}`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Only SUPER_ADMIN can update roles.', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-900">
          Customers &amp; Staff Roles
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          Manage registered customers and role-based access control (RBAC) for admin staff.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        {loading ? (
          <div className="flex h-60 items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading users...
          </div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center text-sm text-neutral-500">No users registered yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-neutral-50/70">
                    <td className="px-5 py-3.5 font-medium text-neutral-900">{u.name}</td>
                    <td className="px-5 py-3.5 text-xs text-neutral-600">{u.email}</td>
                    <td className="px-5 py-3.5 text-xs text-neutral-600">{u.phone || '—'}</td>
                    <td className="px-5 py-3.5 text-xs text-neutral-500">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="inline-flex items-center gap-1.5">
                        <Shield className="h-3.5 w-3.5 text-neutral-400" />
                        <select
                          disabled={busyId === u._id}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          className="h-8 rounded-lg border border-neutral-200 bg-white px-2 text-xs font-medium text-neutral-800"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
