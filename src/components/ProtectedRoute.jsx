import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth';

export default function ProtectedRoute({ children }) {
    const { isAuthenticated, isAdmin, loading, loggingOut } = useAuth();

    const location = useLocation();
    if (loading || loggingOut) {
        return (
            <div className="min-h-screen bg-background-dark flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={location.pathname === "/agendar" ? { booking: true, service: location.state?.service } : null} replace />;
    }

    // Admin não deve acessar painel do cliente
    if (isAdmin) {
        return <Navigate to="/admin" replace />;
    }

    return children;
}
