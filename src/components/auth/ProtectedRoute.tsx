import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
    children: ReactNode;
}

/**
 * Blocks the authenticated area until a real (non-anonymous) session exists.
 *
 * `ensureAuth()` creates an anonymous Supabase session so RLS-scoped tables
 * work per device; that session used to satisfy this guard, which is why a
 * visitor with no login could open /posts, /dashboard, /settings and /data.
 * Anonymous sessions now count as signed out here, and the intended path is
 * kept in `state.from` so the user lands on it after signing in.
 */
export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
    const { isAuthenticated, isLoading, user } = useAuth();
    const location = useLocation();
    const isAnonymous = Boolean((user as { is_anonymous?: boolean } | null)?.is_anonymous);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!isAuthenticated || isAnonymous) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }

    return <>{children}</>;
};
