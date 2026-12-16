"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChefHat, Clock, Flame, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  fetchKitchenOrders,
  updateKitchenItemStatus,
  updateKitchenOrderStatus,
} from "../services/operationsService";
import type { InternalOrderRecord, KitchenItemStatus } from "../types";
import {
  FULFILLMENT_LABELS,
  KITCHEN_STATUS_LABELS,
  ORDER_STATUS_LABELS,
} from "../utils/labels";

export function KitchenKdsBoard() {
  const { can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [branchId, setBranchId] = useState<string>("");
  const [tickets, setTickets] = useState<InternalOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const canView = can("kitchen.view");
  const canUpdate = can("kitchen.update");

  useEffect(() => {
    let cancelled = false;

    async function loadBranches(): Promise<void> {
      try {
        const res = await fetchPublicBranches();
        if (!cancelled) {
          setBranches(res.data);
        }
      } catch {
        // Ignora error transitorio.
      }
    }

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadTickets(): Promise<void> {
      try {
        const res = await fetchKitchenOrders(
          branchId ? Number(branchId) : undefined,
        );
        if (cancelled) {
          return;
        }
        setTickets(res.data);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudieron cargar las comandas activas.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadTickets();

    const interval = window.setInterval(() => {
      void loadTickets();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [canView, branchId, reloadTick]);

  async function handleItemAdvance(
    itemId: number,
    nextStatus: KitchenItemStatus,
  ): Promise<void> {
    setErrorMessage(null);
    try {
      const res = await updateKitchenItemStatus(itemId, nextStatus);
      setTickets((prev) =>
        prev.map((order) => (order.id === res.data.id ? res.data : order)),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible actualizar el ítem.",
      );
    }
  }

  async function handleOrderAdvance(
    orderId: number,
    nextStatus: "preparing" | "ready",
  ): Promise<void> {
    setErrorMessage(null);
    try {
      const res = await updateKitchenOrderStatus(orderId, nextStatus);
      setTickets((prev) =>
        prev.map((order) => (order.id === res.data.id ? res.data : order)),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible actualizar la comanda.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para acceder a la pantalla de cocina (KDS).
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ChefHat className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Cocina (KDS)
            </h1>
            <p className="text-sm text-muted-foreground">
              Cola FIFO de comandas activas con actualización automática cada 15
              segundos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={branchId}
            onChange={(event) => {
              setLoading(true);
              setBranchId(event.target.value);
            }}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">Todas las sedes</option>
            {branches.map((branch) => (
              <option key={branch.id} value={String(branch.id)}>
                {branch.name}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoading(true);
              setReloadTick((prev) => prev + 1);
            }}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Refrescar
          </Button>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Cargando comandas en cocina...
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No hay comandas pendientes en este momento.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tickets.map((ticket) => {
            const isUrgent = ticket.elapsed_minutes >= 20;
            const isWarning = ticket.elapsed_minutes >= 12 && !isUrgent;

            return (
              <article
                key={ticket.id}
                className={`flex flex-col justify-between rounded-xl border-2 bg-card p-4 shadow-xs ${
                  ticket.status === "ready"
                    ? "border-emerald-500/50"
                    : isUrgent
                      ? "border-rose-500/60"
                      : isWarning
                        ? "border-amber-500/60"
                        : "border-border"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                    <div>
                      <p className="font-mono text-sm font-bold">
                        {ticket.code}
                      </p>
                      <p className="text-xs font-medium text-foreground">
                        {ticket.dining_table
                          ? `${ticket.dining_table.name} (${ticket.dining_table.zone})`
                          : `${FULFILLMENT_LABELS[ticket.fulfillment_type]} · ${ticket.customer_name}`}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {ticket.branch?.name} ·{" "}
                        {ORDER_STATUS_LABELS[ticket.status]}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold ${
                        isUrgent
                          ? "bg-rose-500/15 text-rose-700 dark:text-rose-400"
                          : isWarning
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                            : "bg-muted text-foreground"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      <span>{ticket.elapsed_minutes}m</span>
                    </span>
                  </div>

                  {ticket.notes && (
                    <div className="rounded-md bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                      Nota general: {ticket.notes}
                    </div>
                  )}

                  <ul className="space-y-2">
                    {ticket.items.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-lg border border-border bg-muted/30 p-2.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-foreground">
                              <span className="mr-1 rounded bg-secondary px-1 font-mono text-[10px]">
                                R{item.round_number}
                              </span>
                              {item.quantity}x {item.item_name}
                            </p>
                            {item.selected_modifiers.length > 0 && (
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {item.selected_modifiers
                                  .map((m) => m.option_name)
                                  .join(", ")}
                              </p>
                            )}
                            {item.notes && (
                              <p className="mt-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                                {item.notes}
                              </p>
                            )}
                          </div>

                          <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                            {KITCHEN_STATUS_LABELS[item.kitchen_status]}
                          </span>
                        </div>

                        {canUpdate &&
                          item.kitchen_status !== "ready" &&
                          item.kitchen_status !== "served" && (
                            <div className="mt-2 flex justify-end gap-1.5">
                              {item.kitchen_status === "pending" && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    void handleItemAdvance(item.id, "preparing")
                                  }
                                >
                                  <Flame className="mr-1 h-3 w-3" />
                                  Preparar
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="sm"
                                onClick={() =>
                                  void handleItemAdvance(item.id, "ready")
                                }
                              >
                                <CheckCircle2 className="mr-1 h-3 w-3" />
                                Listo
                              </Button>
                            </div>
                          )}
                      </li>
                    ))}
                  </ul>
                </div>

                {canUpdate && ticket.status !== "ready" && (
                  <div className="mt-4 flex gap-2 border-t border-border pt-3">
                    {ticket.status === "confirmed" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() =>
                          void handleOrderAdvance(ticket.id, "preparing")
                        }
                      >
                        Iniciar toda la comanda
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        void handleOrderAdvance(ticket.id, "ready")
                      }
                    >
                      Comanda lista
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
