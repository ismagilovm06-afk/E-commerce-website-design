import { Outlet, Navigate, useLocation } from 'react-router';
import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { CLIENT_CATALOG_PATH } from '../lib/clientArea';
import Header from './Header';
import Footer from './Footer';

export default function Layout() {
  const { user, catalogFallbackMessage } = useApp();
  const { pathname } = useLocation();

  const clientRedirect = useMemo(() => {
    if (!user || user.isAdmin) return null;
    if (pathname === '/admin' || pathname === '/register') {
      return CLIENT_CATALOG_PATH;
    }
    return null;
  }, [user, pathname]);

  if (clientRedirect) {
    return <Navigate to={clientRedirect} replace />;
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />
      {catalogFallbackMessage && (
        <div
          className="text-center text-sm py-2 px-4 bg-amber-50 text-amber-900 border-b border-amber-100"
          role="status"
        >
          {catalogFallbackMessage}
        </div>
      )}
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
