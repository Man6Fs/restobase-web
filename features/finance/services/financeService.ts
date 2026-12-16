import { bffFetch } from "@/lib/bff/client";
import type { InternalOrderRecord } from "@/features/operations/types";
import type { PaginatedResponse } from "@/features/security/types";
import type {
  CashMovementItem,
  CashRegisterItem,
  CloseCashRegisterPayload,
  CollectOrderPayload,
  OpenCashRegisterPayload,
  PrintableReceiptData,
  RecordExpensePayload,
} from "../types";

export async function fetchActiveCashRegister(): Promise<{
  data: CashRegisterItem | null;
}> {
  return bffFetch<{ data: CashRegisterItem | null }>(
    "/api/finance/cash-registers/active",
  );
}

export async function fetchCashRegistersHistory(params?: {
  branch_id?: number;
  status?: string;
  page?: number;
}): Promise<PaginatedResponse<CashRegisterItem>> {
  const query = new URLSearchParams();
  if (params?.branch_id) {
    query.set("branch_id", String(params.branch_id));
  }
  if (params?.status) {
    query.set("status", params.status);
  }
  if (params?.page) {
    query.set("page", String(params.page));
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<PaginatedResponse<CashRegisterItem>>(
    `/api/finance/cash-registers${suffix}`,
  );
}

export async function fetchCashRegisterDetail(
  registerId: number,
): Promise<{ data: CashRegisterItem }> {
  return bffFetch<{ data: CashRegisterItem }>(
    `/api/finance/cash-registers/${registerId}`,
  );
}

export async function openCashRegister(
  payload: OpenCashRegisterPayload,
): Promise<{ data: CashRegisterItem }> {
  return bffFetch<{ data: CashRegisterItem }>(
    "/api/finance/cash-registers/open",
    {
      method: "POST",
      body: payload,
    },
  );
}

export async function collectOrderPayment(
  registerId: number,
  payload: CollectOrderPayload,
): Promise<{
  data: {
    order: InternalOrderRecord;
    movements: CashMovementItem[];
    cash_register: CashRegisterItem;
  };
}> {
  return bffFetch<{
    data: {
      order: InternalOrderRecord;
      movements: CashMovementItem[];
      cash_register: CashRegisterItem;
    };
  }>(`/api/finance/cash-registers/${registerId}/collect`, {
    method: "POST",
    body: payload,
  });
}

export async function recordCashExpense(
  registerId: number,
  payload: RecordExpensePayload,
): Promise<{ data: CashMovementItem }> {
  return bffFetch<{ data: CashMovementItem }>(
    `/api/finance/cash-registers/${registerId}/expenses`,
    {
      method: "POST",
      body: payload,
    },
  );
}

export async function voidCashMovement(
  movementId: number,
  reason: string,
): Promise<{ data: CashMovementItem }> {
  return bffFetch<{ data: CashMovementItem }>(
    `/api/finance/cash-movements/${movementId}/void`,
    {
      method: "PATCH",
      body: { reason },
    },
  );
}

export async function closeCashRegister(
  registerId: number,
  payload: CloseCashRegisterPayload,
): Promise<{ data: CashRegisterItem }> {
  return bffFetch<{ data: CashRegisterItem }>(
    `/api/finance/cash-registers/${registerId}/close`,
    {
      method: "POST",
      body: payload,
    },
  );
}

export async function fetchReceiptData(
  movementId: number,
): Promise<{ data: PrintableReceiptData }> {
  return bffFetch<{ data: PrintableReceiptData }>(
    `/api/finance/cash-movements/${movementId}/receipt`,
  );
}
