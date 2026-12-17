import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';
import AdminRoute from '../components/auth/AdminRoute';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AdminRoute>
      {({ adminUser, handleSignOut }) => (
        <div className="flex min-h-screen bg-neutral-50 text-neutral-900">
          <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

          <div className="flex min-w-0 flex-1 flex-col">
            <AdminHeader
              onMenuClick={() => setSidebarOpen(true)}
              adminEmail={adminUser.email}
              onSignOut={handleSignOut}
            />
            <main className="flex-1 p-4 sm:p-6 lg:p-8">
              <Outlet />
            </main>
          </div>
        </div>
      )}
    </AdminRoute>
  );
}
