import { Navigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import type { Module } from "@/lib/permissions";
import { MarbleBackground } from "@/components/layout/MarbleBackground";

interface ProtectedRouteProps {
  children: React.ReactNode;
  module?: Module;
}

export function ProtectedRoute({ children, module }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const { canAccessModule } = usePermissions();

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center">
        <MarbleBackground />
        <p className="relative z-10 font-serif text-lg text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to="/" replace />;
  }

  if (module && !canAccessModule(module)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
