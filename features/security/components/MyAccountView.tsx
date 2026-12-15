"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Monitor, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import {
  changePasswordRequest,
  fetchActiveSessions,
  revokeActiveSession,
} from "../services/authService";
import type { ApiSessionItem } from "../types";
import { translateRoleName } from "../utils/permissions";
import { useAuth } from "./AuthProvider";

export function MyAccountView() {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState<ApiSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSessions(): Promise<void> {
      try {
        const response = await fetchActiveSessions();
        if (!cancelled) {
          setSessions(response.data);
        }
      } finally {
        if (!cancelled) {
          setLoadingSessions(false);
        }
      }
    }

    void loadSessions();

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  async function handleChangePassword(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setPasswordStatus(null);
    setPasswordError(null);
    setSavingPassword(true);

    try {
      const response = await changePasswordRequest({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPasswordStatus(response.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setLoadingSessions(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setPasswordError(
        error instanceof BffError
          ? error.message
          : "No se pudo actualizar la contraseña.",
      );
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleRevokeSession(item: ApiSessionItem): Promise<void> {
    await revokeActiveSession(item.id);
    if (item.is_current) {
      await logout();

      return;
    }
    setLoadingSessions(true);
    setReloadTick((prev) => prev + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Mi Cuenta y Sesiones
        </h1>
        <p className="text-sm text-muted-foreground">
          {user?.name} ({user?.email}) ·{" "}
          {user?.roles.map(translateRoleName).join(", ")}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold">Cambiar contraseña</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Al actualizar tu clave, todas las demás sesiones activas se
            revocarán automáticamente.
          </p>

          {passwordStatus && (
            <div className="mt-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
              {passwordStatus}
            </div>
          )}

          {passwordError && (
            <div className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {passwordError}
            </div>
          )}

          <form
            onSubmit={(event) => void handleChangePassword(event)}
            className="mt-4 space-y-4"
          >
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Contraseña actual</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Nueva contraseña</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">
                Confirmar nueva contraseña
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" disabled={savingPassword}>
              {savingPassword ? "Actualizando..." : "Actualizar contraseña"}
            </Button>
          </form>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold">Sesiones activas</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Control real de dispositivos con sesión vigente en el servidor.
          </p>

          <div className="mt-4 space-y-3">
            {loadingSessions ? (
              <p className="text-sm text-muted-foreground">
                Cargando sesiones...
              </p>
            ) : sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No hay sesiones activas registradas.
              </p>
            ) : (
              sessions.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <Monitor className="mt-0.5 h-4 w-4 text-muted-foreground" />
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">
                          IP: {item.ip_address ?? "Desconocida"}
                        </p>
                        {item.is_current && (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Sesión actual
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {item.user_agent ?? "Cliente HTTP"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Última actividad:{" "}
                        {new Date(item.last_activity_at).toLocaleString("es-PE")}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleRevokeSession(item)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
