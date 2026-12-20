import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

export function ProtectedRoute() {
  const { user, isReady } = useAuth();
  const location = useLocation();
  if (!isReady) return <Spinner label="Loading your account" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isReady } = useAuth();
  if (!isReady) return <Spinner label="Loading" />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}
