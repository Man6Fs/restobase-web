"use client";

import type { ReactNode } from "react";
import { AppSidebar } from "./AppSidebar";
import { AuthProvider, useAuth } from "./AuthProvider";

function CpanelInnerShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-sm font-medium text-foreground">
            Validando sesión activa...
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Verificando permisos de acceso en el servidor
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-muted/30">
      <AppSidebar />
      <main className="flex-1 overflow-x-hidden p-6 lg:p-8">{children}</main>
    </div>
  );
}

export function CpanelShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider redirectOnUnauthorized>
      <CpanelInnerShell>{children}</CpanelInnerShell>
    </AuthProvider>
  );
}
