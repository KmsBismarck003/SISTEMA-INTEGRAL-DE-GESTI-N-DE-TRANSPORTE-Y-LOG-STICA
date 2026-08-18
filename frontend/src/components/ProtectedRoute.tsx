import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: Array<'ADMIN' | 'SUPERVISOR' | 'OPERATOR' | 'ANALYST'>;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { loading, isAuthenticated, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center" style={{ background: 'var(--bg-page)' }}>
        <div className="relative flex flex-col items-center">
          <div
            className="h-16 w-16 animate-spin rounded-full border-4 border-t-2"
            style={{
              borderColor: 'var(--border-base)',
              borderTopColor: 'var(--accent)',
            }}
          ></div>
          <p
            className="mt-4 font-sans text-sm font-medium tracking-widest uppercase animate-pulse"
            style={{ color: 'var(--text-muted)' }}
          >
            Cargando SIG-LOG...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated()) {
    // Redirect to login page but save the current location they were trying to go to
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !hasRole(allowedRoles as string[])) {
    // Redirect to home dashboard if the role is not allowed
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
