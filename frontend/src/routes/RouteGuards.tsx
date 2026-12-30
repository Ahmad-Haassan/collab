import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

function FullScreenSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0E0F13]">
      <div className="flex items-center gap-3 text-sm text-[#9CA3AF]">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#E0243C] border-t-transparent" />
        Loading your ledger...
      </div>
    </div>
  );
}

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <FullScreenSpinner />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <FullScreenSpinner />;
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
