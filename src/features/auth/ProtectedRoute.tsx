/**
 * Guards personal routes (PROMPT 12). Redirects to /login ONLY when
 * Supabase is configured and nobody is signed in. In local/demo mode
 * the route renders normally — personal features work on this device
 * and are labelled as local data.
 */
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

import { PageLoading } from '../../components/layout/PageLoading';
import { useAuth } from './AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { configured, user, loading } = useAuth();
  const location = useLocation();

  if (!configured) return <>{children}</>;
  if (loading) return <PageLoading />;
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
