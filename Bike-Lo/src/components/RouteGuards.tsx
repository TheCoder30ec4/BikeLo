import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";

function AuthLoading() {
  return (
    <div role="status" className="min-h-screen flex items-center justify-center pt-20">
      <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

/** Renders children only for signed-in users. Waits for the session check before redirecting. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <AuthLoading />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

/** Renders children only for admins. Waits for the session check before redirecting. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();
  if (isLoading) return <AuthLoading />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}
