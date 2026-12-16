"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarClock,
  ChefHat,
  ClipboardList,
  MessageSquareQuote,
  RefreshCw,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import { PAYMENT_METHOD_LABELS } from "@/features/finance/utils/labels";
import { ORDER_CHANNEL_LABELS } from "@/features/operations/utils/labels";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import { translateRoleName } from "@/features/security/utils/permissions";
import { BffError } from "@/lib/bff/client";
import { fetchDashboardSummary } from "../services/reportService";
import type { DashboardSummaryData } from "../types";

export function DashboardExecutiveView() {
  const { user, can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [branchId, setBranchId] = useState<string>("");
  const [dashboard, setDashboard] = useState<DashboardSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const canViewDashboard = can("dashboard.view");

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
    if (!canViewDashboard) {
      return;
    }

    let cancelled = false;

    async function loadDashboard(): Promise<void> {
      try {
        const res = await fetchDashboardSummary({
          branch_id: branchId ? Number(branchId) : undefined,
        });
        if (cancelled) {
          return;
        }
        setDashboard(res.data);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudieron cargar los indicadores gerenciales.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [canViewDashboard, branchId, reloadTick]);

  const symbol = dashboard?.restaurant.currency_symbol ?? "S/";
  const maxDailySale = Math.max(
    1,
    ...(dashboard?.daily_series.map((d) =>
      Math.max(d.gross_sales, d.collected_sales),
    ) ?? [1]),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dashboard Gerencial
          </h1>
          <p className="text-sm text-muted-foreground">
            Hola, {user?.name} ({user?.roles.map(translateRoleName).join(", ")})
            {dashboard
              ? ` · Periodo ${dashboard.filters.date_from} al ${dashboard.filters.date_to}`
              : ""}
          </p>
        </div>

        {canViewDashboard && (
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
        )}
      </div>

      {!canViewDashboard ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          Usa el menú lateral para acceder a tus módulos operativos asignados.
        </div>
      ) : errorMessage ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      ) : loading || !dashboard ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Cargando métricas en tiempo real...
        </div>
      ) : (
        <>
          {/* KPIs Financieros (últimos 7 días) */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Ventas Brutas (7 días)
              </p>
              <p className="mt-2 text-2xl font-bold">
                {symbol} {dashboard.kpis.gross_sales.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {dashboard.kpis.total_orders} pedidos válidos · Ticket prom.{" "}
                {symbol} {dashboard.kpis.average_ticket.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Cobrado en Caja
              </p>
              <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {symbol} {dashboard.kpis.collected_sales.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pendiente de cobro: {symbol}{" "}
                {dashboard.kpis.pending_collection.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Flujo Neto de Caja
              </p>
              <p className="mt-2 text-2xl font-bold">
                {symbol} {dashboard.kpis.net_cash_flow.toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Egresos menores: {symbol}{" "}
                {dashboard.kpis.total_expenses.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Turnos de Caja
              </p>
              <p className="mt-2 text-2xl font-bold">
                {dashboard.live_operations.open_cash_registers} abierta(s)
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {dashboard.cash_registers_summary.closed_shifts} cerradas · Dif.{" "}
                {symbol}{" "}
                {dashboard.cash_registers_summary.total_cash_difference.toFixed(
                  2,
                )}
              </p>
            </div>
          </div>

          {/* Pulso Operativo en Tiempo Real */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              href="/cpanel/operacion/mesas"
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <UtensilsCrossed className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Mesas ocupadas</p>
                <p className="text-lg font-bold">
                  {dashboard.live_operations.tables_occupied} /{" "}
                  {dashboard.live_operations.tables_total}
                </p>
              </div>
            </Link>

            <Link
              href="/cpanel/operacion/pedidos"
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <ClipboardList className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Pedidos activos</p>
                <p className="text-lg font-bold">
                  {dashboard.live_operations.active_orders}
                </p>
              </div>
            </Link>

            <Link
              href="/cpanel/operacion/cocina"
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <ChefHat className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Cola de cocina</p>
                <p className="text-lg font-bold">
                  {dashboard.live_operations.kitchen_queue}
                </p>
              </div>
            </Link>

            <Link
              href="/cpanel/operacion/reservas"
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <CalendarClock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Reservas hoy</p>
                <p className="text-lg font-bold">
                  {dashboard.live_operations.today_reservations}
                </p>
              </div>
            </Link>

            <Link
              href="/cpanel/web/resenas"
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
            >
              <MessageSquareQuote className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">
                  Reseñas pendientes
                </p>
                <p className="text-lg font-bold">
                  {dashboard.live_operations.pending_reviews}
                </p>
              </div>
            </Link>
          </div>

          {/* Gráfico de Serie Diaria + Top Productos */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-border bg-card p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold">
                    Evolución diaria de ventas (últimos 7 días)
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Comparativa de ventas brutas vs. cobros en caja
                  </p>
                </div>
                {can("reports.view") && (
                  <Link
                    href="/cpanel/finanzas/reportes"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    <span>Ir a reportes</span>
                  </Link>
                )}
              </div>

              <div className="space-y-3">
                {dashboard.daily_series.map((day) => {
                  const grossPct = Math.round(
                    (day.gross_sales / maxDailySale) * 100,
                  );
                  const collectedPct = Math.round(
                    (day.collected_sales / maxDailySale) * 100,
                  );

                  return (
                    <div key={day.date} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-medium">{day.date}</span>
                        <span className="text-muted-foreground">
                          {day.orders_count} ped. · Bruto {symbol}{" "}
                          {day.gross_sales.toFixed(2)} · Cobrado {symbol}{" "}
                          {day.collected_sales.toFixed(2)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${grossPct}%` }}
                          />
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${collectedPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-base font-semibold">
                  Top productos del periodo
                </h2>
                {dashboard.top_products.length === 0 ? (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Sin ventas registradas en los últimos 7 días.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-border text-xs">
                    {dashboard.top_products.slice(0, 6).map((prod) => (
                      <li
                        key={prod.sku}
                        className="flex items-center justify-between py-2"
                      >
                        <div>
                          <p className="font-medium">{prod.item_name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {prod.total_quantity} unid. · {prod.sku}
                          </p>
                        </div>
                        <span className="font-mono font-semibold">
                          {symbol} {prod.total_revenue.toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border bg-card p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold">
                    Cobros por medio y canales
                  </h2>
                  {can("cash_registers.view") && (
                    <Link
                      href="/cpanel/finanzas/caja"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      <span>Caja</span>
                    </Link>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  {dashboard.by_payment_method.map((m) => (
                    <div
                      key={m.payment_method}
                      className="flex items-center justify-between"
                    >
                      <span className="text-muted-foreground">
                        {PAYMENT_METHOD_LABELS[m.payment_method]}
                      </span>
                      <span className="font-mono font-semibold">
                        {symbol} {m.total_amount.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {dashboard.by_channel.length > 0 && (
                  <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-xs">
                    {dashboard.by_channel.map((ch) => (
                      <div
                        key={ch.channel}
                        className="flex items-center justify-between"
                      >
                        <span className="text-muted-foreground">
                          {ORDER_CHANNEL_LABELS[ch.channel] ?? ch.channel} (
                          {ch.orders_count})
                        </span>
                        <span className="font-mono font-semibold">
                          {symbol} {ch.gross_sales.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
