"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BarChart3, FileSpreadsheet, FileText, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import {
  PAYMENT_METHODS_LIST,
  PAYMENT_METHOD_LABELS,
} from "@/features/finance/utils/labels";
import { ORDER_CHANNEL_LABELS } from "@/features/operations/utils/labels";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  downloadSalesReportFile,
  fetchSalesReport,
} from "../services/reportService";
import type { ReportFilterParams, SalesReportData } from "../types";

function formatLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

export function ReportsManager() {
  const { can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);

  const [branchId, setBranchId] = useState<string>("");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [channel, setChannel] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("");

  const [appliedFilters, setAppliedFilters] = useState<ReportFilterParams>({});
  const [report, setReport] = useState<SalesReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingFormat, setExportingFormat] = useState<
    "pdf" | "xlsx" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canView = can("reports.view");
  const canExport = can("reports.export");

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

    async function loadReport(): Promise<void> {
      try {
        const res = await fetchSalesReport(appliedFilters);
        if (cancelled) {
          return;
        }
        setReport(res.data);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo generar el reporte de ventas.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadReport();

    return () => {
      cancelled = true;
    };
  }, [canView, appliedFilters]);

  function handleApplyFilters(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setLoading(true);
    setAppliedFilters({
      branch_id: branchId ? Number(branchId) : undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      channel: channel || undefined,
      payment_method: paymentMethod || undefined,
    });
  }

  function applyQuickRange(daysBack: number): void {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - daysBack);
    const fromStr = formatLocalIsoDate(start);
    const toStr = formatLocalIsoDate(end);

    setDateFrom(fromStr);
    setDateTo(toStr);
    setLoading(true);
    setAppliedFilters({
      branch_id: branchId ? Number(branchId) : undefined,
      date_from: fromStr,
      date_to: toStr,
      channel: channel || undefined,
      payment_method: paymentMethod || undefined,
    });
  }

  async function handleExport(format: "pdf" | "xlsx"): Promise<void> {
    setErrorMessage(null);
    setExportingFormat(format);
    try {
      await downloadSalesReportFile(format, appliedFilters);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible descargar el reporte.",
      );
    } finally {
      setExportingFormat(null);
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para visualizar los reportes financieros.
      </div>
    );
  }

  const symbol = report?.restaurant.currency_symbol ?? "S/";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Reportes Gerenciales
            </h1>
            <p className="text-sm text-muted-foreground">
              Fuente única de ventas, flujo de caja y productos, exportable a
              PDF y Excel (.xlsx).
            </p>
          </div>
        </div>

        {canExport && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={exportingFormat !== null}
              onClick={() => void handleExport("pdf")}
            >
              <FileText className="mr-1.5 h-4 w-4 text-rose-600" />
              {exportingFormat === "pdf" ? "Generando PDF..." : "Exportar PDF"}
            </Button>
            <Button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => void handleExport("xlsx")}
            >
              <FileSpreadsheet className="mr-1.5 h-4 w-4" />
              {exportingFormat === "xlsx"
                ? "Generando Excel..."
                : "Exportar Excel"}
            </Button>
          </div>
        )}
      </div>

      {/* Filtros */}
      <form
        onSubmit={handleApplyFilters}
        className="space-y-3 rounded-xl border border-border bg-card p-4"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Sede
            </label>
            <select
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Todas las sedes</option>
              {branches.map((branch) => (
                <option key={branch.id} value={String(branch.id)}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Desde
            </label>
            <input
              type="date"
              value={dateFrom || report?.filters.date_from || ""}
              onChange={(event) => setDateFrom(event.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Hasta
            </label>
            <input
              type="date"
              value={dateTo || report?.filters.date_to || ""}
              onChange={(event) => setDateTo(event.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Canal
            </label>
            <select
              value={channel}
              onChange={(event) => setChannel(event.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Todos los canales</option>
              {Object.entries(ORDER_CHANNEL_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">
              Medio de pago
            </label>
            <select
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Todos los medios</option>
              {PAYMENT_METHODS_LIST.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" variant="secondary">
            <Filter className="mr-1.5 h-4 w-4" />
            Aplicar
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border pt-2.5 text-xs">
          <span className="self-center text-muted-foreground">
            Accesos rápidos:
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => applyQuickRange(0)}
          >
            Hoy
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => applyQuickRange(6)}
          >
            Últimos 7 días
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => applyQuickRange(29)}
          >
            Últimos 30 días
          </Button>
        </div>
      </form>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {loading || !report ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Generando reporte consolidado...
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs uppercase text-muted-foreground">
                Ventas brutas
              </p>
              <p className="mt-1 text-xl font-bold">
                {symbol} {report.kpis.gross_sales.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">
                {report.kpis.total_orders} pedidos válidos (
                {report.kpis.cancelled_orders} anulados)
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs uppercase text-muted-foreground">
                Cobrado en caja
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {symbol} {report.kpis.collected_sales.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">
                Pendiente: {symbol} {report.kpis.pending_collection.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs uppercase text-muted-foreground">
                Egresos / Flujo neto
              </p>
              <p className="mt-1 text-xl font-bold">
                {symbol} {report.kpis.net_cash_flow.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">
                Egresos: {symbol} {report.kpis.total_expenses.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-xs uppercase text-muted-foreground">
                Ticket promedio
              </p>
              <p className="mt-1 text-xl font-bold">
                {symbol} {report.kpis.average_ticket.toFixed(2)}
              </p>
              <p className="text-xs text-muted-foreground">
                Arqueos dif.: {symbol}{" "}
                {report.cash_registers_summary.total_cash_difference.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Desglose por Sede y Medio de Pago */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">Ventas por sede</h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/50 uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Sede</th>
                    <th className="px-4 py-2.5 text-right">Pedidos</th>
                    <th className="px-4 py-2.5 text-right">Ventas brutas</th>
                    <th className="px-4 py-2.5 text-right">Pagado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {report.by_branch.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-5 text-center text-muted-foreground"
                      >
                        Sin registros en el periodo.
                      </td>
                    </tr>
                  ) : (
                    report.by_branch.map((row) => (
                      <tr key={row.branch_id}>
                        <td className="px-4 py-2.5 font-medium">
                          {row.branch_name}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {row.orders_count}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold">
                          {symbol} {row.gross_sales.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {symbol} {row.paid_amount.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <h2 className="text-sm font-semibold">
                  Cobros por medio de pago
                </h2>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/50 uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Medio de pago</th>
                    <th className="px-4 py-2.5 text-right">Movimientos</th>
                    <th className="px-4 py-2.5 text-right">Total cobrado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {report.by_payment_method.map((row) => (
                    <tr key={row.payment_method}>
                      <td className="px-4 py-2.5 font-medium">
                        {PAYMENT_METHOD_LABELS[row.payment_method]}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {row.movements_count}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">
                        {symbol} {row.total_amount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top 10 Productos */}
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">
                Top 10 productos más vendidos
              </h2>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Producto</th>
                  <th className="px-4 py-2.5 text-right">Unidades</th>
                  <th className="px-4 py-2.5 text-right">Ingresos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.top_products.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-5 text-center text-muted-foreground"
                    >
                      Sin productos vendidos en el periodo.
                    </td>
                  </tr>
                ) : (
                  report.top_products.map((prod) => (
                    <tr key={prod.sku}>
                      <td className="px-4 py-2.5 font-mono">{prod.sku}</td>
                      <td className="px-4 py-2.5 font-medium">
                        {prod.item_name}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {prod.total_quantity}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold">
                        {symbol} {prod.total_revenue.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Serie diaria tabular */}
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">
                Detalle diario ({report.daily_series.length} días)
              </h2>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Fecha</th>
                  <th className="px-4 py-2.5 text-right">Pedidos</th>
                  <th className="px-4 py-2.5 text-right">Ventas brutas</th>
                  <th className="px-4 py-2.5 text-right">Cobrado</th>
                  <th className="px-4 py-2.5 text-right">Egresos</th>
                  <th className="px-4 py-2.5 text-right">Flujo neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {report.daily_series.map((day) => (
                  <tr key={day.date}>
                    <td className="px-4 py-2.5 font-mono font-medium">
                      {day.date}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {day.orders_count}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">
                      {symbol} {day.gross_sales.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                      {symbol} {day.collected_sales.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-rose-600 dark:text-rose-400">
                      {symbol} {day.expenses.toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold">
                      {symbol} {day.net_cash_flow.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
