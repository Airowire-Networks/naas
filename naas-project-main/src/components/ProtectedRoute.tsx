import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { canAccessRoute, isAdminRole, type UserType } from '@/lib/rbac';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * ProtectedRoute — enforces role-based access on every route.
 * Route access is controlled by role via canAccessRoute() (RBAC).
 * Permissions control sidebar visibility only — not route blocking.
 *
 * Logic:
 *   1. Not logged in → /auth
 *   2. Role not yet loaded → show loading
 *   3. Admin-only pages require admin role
 *   4. Role cannot access this route → /access-denied
 *   5. Otherwise → render children
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading, userType } = useAuth();
  const location = useLocation();
  const pathname = location.pathname;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading authentication...</div>
      </div>
    );
  }

  // Not authenticated — redirect to login
  if (!user) {
    console.info('🔐 User not authenticated, redirecting to /auth');
    return <Navigate to="/auth" replace />;
  }

  // Role not yet resolved — keep loading
  if (!userType) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">Verifying permissions...</div>
      </div>
    );
  }

  // Admin-only pages
  const adminOnlyPaths = ['/users', '/roles', '/role-comparison'];
  if (adminOnlyPaths.some(path => pathname.startsWith(path)) && !isAdminRole(userType)) {
    console.warn(`🚫 Non-admin user (${userType}) tried to access admin page: ${pathname}`);
    return <Navigate to="/access-denied" replace />;
  }

  // General role-based access check
  if (!canAccessRoute(userType, pathname)) {
    console.warn(`🚫 Access denied for user (${userType}) on route: ${pathname}`);
    return <Navigate to="/access-denied" replace />;
  }

  return <>{children}</>;
}

