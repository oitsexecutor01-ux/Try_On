import { Outlet } from 'react-router-dom';
import Navbar from '../components/storefront/Navbar';
import Footer from '../components/storefront/Footer';
import CompareFloatingBar from '../components/storefront/CompareFloatingBar';

export default function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CompareFloatingBar />
    </div>
  );
}
