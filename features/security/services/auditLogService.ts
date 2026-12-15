import { bffFetch } from "@/lib/bff/client";
import type { AuditLogItem, PaginatedResponse } from "../types";

export interface AuditLogQueryParams {
  action?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
}

export async function fetchAuditLogs(
  params: AuditLogQueryParams = {},
): Promise<PaginatedResponse<AuditLogItem>> {
  const query = new URLSearchParams();
  if (params.action) {
    query.set("action", params.action);
  }
  if (params.date_from) {
    query.set("date_from", params.date_from);
  }
  if (params.date_to) {
    query.set("date_to", params.date_to);
  }
  if (params.page) {
    query.set("page", String(params.page));
  }
  if (params.per_page) {
    query.set("per_page", String(params.per_page));
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<PaginatedResponse<AuditLogItem>>(
    `/api/security/audit-logs${suffix}`,
  );
}
