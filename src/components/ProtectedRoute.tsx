import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  requireCompany?: boolean;
}

export function ProtectedRoute({ children, requireCompany = true }: ProtectedRouteProps) {
  const { user, loading, companiesLoading, currentCompany } = useAuth();

  if (loading || companiesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
        <div className="text-sm text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  if (requireCompany && !currentCompany) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
