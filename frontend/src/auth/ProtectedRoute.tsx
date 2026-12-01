import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { homeFor, useAuth } from '../auth/AuthContext';
import type { Role } from '../api/types';

export function ProtectedRoute({
  roles,
  children,
}: {
  roles: Role[];
  children: ReactNode;
}) {
  const { session } = useAuth();

  if (!session) return <Navigate to="/login" replace />;
  if (!roles.includes(session.user.role)) {
    return <Navigate to={homeFor(session.user.role)} replace />;
  }

  return <>{children}</>;
}
