"use client";

import Link from "next/link";
import { ShieldCheck, Users, FileSearch, KeyRound } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { translateRoleName } from "../utils/permissions";

export function DashboardHomeView() {
  const { user, modules, session, can } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Bienvenido, {user?.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          Perfil activo:{" "}
          <span className="font-medium text-foreground">
            {user?.roles.map(translateRoleName).join(", ")}
          </span>{" "}
          · Módulos habilitados: {modules.length}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            Sesión autenticada
          </p>
          <p className="mt-2 text-lg font-semibold">
            {session ? `ID #${session.id}` : "Activa"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            IP: {session?.ip_address ?? "Local"}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            Permisos asignados
          </p>
          <p className="mt-2 text-lg font-semibold">
            {user?.permissions.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Control granular bajo guard API
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            Módulos visibles
          </p>
          <p className="mt-2 text-lg font-semibold">{modules.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Sincronizados con el menú lateral
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            Último acceso
          </p>
          <p className="mt-2 text-sm font-semibold">
            {user?.last_login_at
              ? new Date(user.last_login_at).toLocaleString("es-PE")
              : "Sesión actual"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Protección por inactividad activa
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold">
          Accesos rápidos de seguridad y administración
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestiona cuentas, roles granulares, auditoría y tus sesiones activas.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {can("users.view") && (
            <Link
              href="/cpanel/seguridad/usuarios"
              className="flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent"
            >
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Usuarios</p>
                <p className="text-xs text-muted-foreground">
                  Altas, edición y estado
                </p>
              </div>
            </Link>
          )}

          {can("roles.view") && (
            <Link
              href="/cpanel/seguridad/roles"
              className="flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent"
            >
              <ShieldCheck className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Roles y Permisos</p>
                <p className="text-xs text-muted-foreground">
                  Matriz granular por módulo
                </p>
              </div>
            </Link>
          )}

          {can("audit_logs.view") && (
            <Link
              href="/cpanel/seguridad/auditoria"
              className="flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent"
            >
              <FileSearch className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Auditoría</p>
                <p className="text-xs text-muted-foreground">
                  Trazabilidad de acciones
                </p>
              </div>
            </Link>
          )}

          <Link
            href="/cpanel/seguridad/mi-cuenta"
            className="flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent"
          >
            <KeyRound className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm font-medium">Mi Cuenta</p>
              <p className="text-xs text-muted-foreground">
                Contraseña y sesiones
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
