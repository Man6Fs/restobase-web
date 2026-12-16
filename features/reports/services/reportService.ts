import { BffError, bffFetch } from "@/lib/bff/client";
import type {
  DashboardSummaryData,
  ReportFilterParams,
  SalesReportData,
} from "../types";

function buildQueryString(params: ReportFilterParams = {}): string {
  const query = new URLSearchParams();
  if (params.branch_id) {
    query.set("branch_id", String(params.branch_id));
  }
  if (params.date_from) {
    query.set("date_from", params.date_from);
  }
  if (params.date_to) {
    query.set("date_to", params.date_to);
  }
  if (params.channel) {
    query.set("channel", params.channel);
  }
  if (params.payment_method) {
    query.set("payment_method", params.payment_method);
  }

  const serialized = query.toString();

  return serialized ? `?${serialized}` : "";
}

export async function fetchDashboardSummary(
  params: ReportFilterParams = {},
): Promise<{ data: DashboardSummaryData }> {
  return bffFetch<{ data: DashboardSummaryData }>(
    `/api/reports/dashboard${buildQueryString(params)}`,
  );
}

export async function fetchSalesReport(
  params: ReportFilterParams = {},
): Promise<{ data: SalesReportData }> {
  return bffFetch<{ data: SalesReportData }>(
    `/api/reports/sales${buildQueryString(params)}`,
  );
}

export async function downloadSalesReportFile(
  format: "pdf" | "xlsx",
  params: ReportFilterParams = {},
): Promise<void> {
  const url = `/api/reports/export/${format}${buildQueryString(params)}`;
  const response = await fetch(url, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!response.ok) {
    let message = "No fue posible exportar el reporte.";
    try {
      const parsed = (await response.json()) as { message?: string };
      if (parsed.message) {
        message = parsed.message;
      }
    } catch {
      // Mantiene el mensaje genérico.
    }
    throw new BffError(message, response.status);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") ?? "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match?.[1] ?? `reporte-ventas.${format}`;

  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(objectUrl);
}
