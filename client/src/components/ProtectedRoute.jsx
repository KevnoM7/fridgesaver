import { Navigate, Outlet } from 'react-router-dom';
import { getToken } from '../api';
import { hasActiveSession } from '../utils/session';

export default function ProtectedRoute() {
  const token = getToken();
  if (!token) return <Navigate to="/login" replace />;
  if (!hasActiveSession(token)) return <Navigate to="/login?expired=1" replace />;
  return <Outlet />;
}
