import { Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[#524B69]">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center space-y-3">
          <ShieldAlert className="h-10 w-10 text-rose-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#1E1B2E]">Administrator Access Required</h1>
          <p className="text-sm text-[#524B69]">
            Your account (<strong>{user.email}</strong>) has standard <code>user</code> role. Only
            authorized administrators can access the moderation dashboard.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
