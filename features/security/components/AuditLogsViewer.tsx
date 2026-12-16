"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Eye, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { fetchAuditLogs } from "../services/auditLogService";
import type { AuditLogItem, PaginationMeta } from "../types";
import { useAuth } from "./AuthProvider";

export function AuditLogsViewer() {
  const { can } = useAuth();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [actionInput, setActionInput] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [selectedLog, setSelectedLog] = useState<AuditLogItem | null>(null);

  const canView = can("audit_logs.view");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadLogs(): Promise<void> {
      try {
        const response = await fetchAuditLogs({
          action: actionFilter || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page,
          per_page: 15,
        });

        if (cancelled) {
          return;
        }

        setLogs(response.data);
        setMeta(response.meta);
        setErrorMessage(null);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof BffError
            ? error.message
            : "No fue posible cargar la bitácora de auditoría.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadLogs();

    return () => {
      cancelled = true;
    };
  }, [canView, actionFilter, dateFrom, dateTo, page]);

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setPage(1);
    setLoading(true);
    setActionFilter(actionInput.trim());
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para consultar la bitácora de auditoría.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Bitácora de Auditoría
        </h1>
        <p className="text-sm text-muted-foreground">
          Registro inmutable de accesos y operaciones críticas del sistema.
        </p>
      </div>

      <form
        onSubmit={handleFilterSubmit}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
      >
        <div className="min-w-56 flex-1 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Acción
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={actionInput}
              onChange={(event) => setActionInput(event.target.value)}
              placeholder="ej. auth.login, users.updated..."
              className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Desde
          </label>
          <input
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setPage(1);
              setLoading(true);
              setDateFrom(event.target.value);
            }}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Hasta
          </label>
          <input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setPage(1);
              setLoading(true);
              setDateTo(event.target.value);
            }}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <Button type="submit" variant="secondary">
          Filtrar
        </Button>
      </form>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Fecha y hora</th>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Acción</th>
              <th className="px-4 py-3 font-medium">IP</th>
              <th className="px-4 py-3 text-right font-medium">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Cargando registros de auditoría...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No hay eventos registrados para los criterios seleccionados.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleString("es-PE")}
                  </td>
                  <td className="px-4 py-3">
                    {log.user ? (
                      <div>
                        <p className="font-medium">{log.user.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {log.user.email}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Sistema
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs text-secondary-foreground">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {log.ip_address ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedLog(log)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Página {meta.current_page} de {meta.last_page} ({meta.total}{" "}
            eventos)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((prev) => Math.max(prev - 1, 1));
              }}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => {
                setLoading(true);
                setPage((prev) => prev + 1);
              }}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Detalle de evento #{selectedLog.id}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid gap-2 rounded-lg bg-muted/50 p-3 sm:grid-cols-2">
                <p>
                  <span className="font-semibold">Acción:</span>{" "}
                  {selectedLog.action}
                </p>
                <p>
                  <span className="font-semibold">Fecha:</span>{" "}
                  {new Date(selectedLog.created_at).toLocaleString("es-PE")}
                </p>
                <p>
                  <span className="font-semibold">Entidad:</span>{" "}
                  {selectedLog.auditable_type ?? "—"} (ID:{" "}
                  {selectedLog.auditable_id ?? "—"})
                </p>
                <p>
                  <span className="font-semibold">IP:</span>{" "}
                  {selectedLog.ip_address ?? "—"}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1 font-semibold">Valores anteriores</p>
                  <pre className="max-h-60 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px]">
                    {selectedLog.old_values
                      ? JSON.stringify(selectedLog.old_values, null, 2)
                      : "Sin valores anteriores"}
                  </pre>
                </div>
                <div>
                  <p className="mb-1 font-semibold">Valores nuevos</p>
                  <pre className="max-h-60 overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-[11px]">
                    {selectedLog.new_values
                      ? JSON.stringify(selectedLog.new_values, null, 2)
                      : "Sin valores nuevos"}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
