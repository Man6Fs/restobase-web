import { bffFetch } from "@/lib/bff/client";
import type { PaginatedResponse } from "@/features/security/types";
import type {
  CreateInternalOrderPayload,
  CreateReservationPayload,
  DiningTableItem,
  DiningTableStatus,
  InternalOrderRecord,
  KitchenItemStatus,
  OrderItemInputPayload,
  OrderStatus,
  ReservationAvailabilityData,
  ReservationItem,
  ReservationStatus,
  SaveDiningTablePayload,
} from "../types";

export async function fetchDiningTables(params?: {
  branch_id?: number;
  status?: string;
}): Promise<{ data: DiningTableItem[] }> {
  const query = new URLSearchParams();
  if (params?.branch_id) {
    query.set("branch_id", String(params.branch_id));
  }
  if (params?.status) {
    query.set("status", params.status);
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<{ data: DiningTableItem[] }>(
    `/api/operations/tables${suffix}`,
  );
}

export async function createDiningTable(
  payload: SaveDiningTablePayload,
): Promise<{ data: DiningTableItem }> {
  return bffFetch<{ data: DiningTableItem }>("/api/operations/tables", {
    method: "POST",
    body: payload,
  });
}

export async function updateDiningTable(
  tableId: number,
  payload: Partial<SaveDiningTablePayload>,
): Promise<{ data: DiningTableItem }> {
  return bffFetch<{ data: DiningTableItem }>(
    `/api/operations/tables/${tableId}`,
    {
      method: "PUT",
      body: payload,
    },
  );
}

export async function updateDiningTableStatus(
  tableId: number,
  status: DiningTableStatus,
): Promise<{ data: DiningTableItem }> {
  return bffFetch<{ data: DiningTableItem }>(
    `/api/operations/tables/${tableId}/status`,
    {
      method: "PATCH",
      body: { status },
    },
  );
}

export async function deactivateDiningTable(
  tableId: number,
): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(`/api/operations/tables/${tableId}`, {
    method: "DELETE",
  });
}

export interface OrdersFilterParams {
  branch_id?: number;
  status?: string;
  channel?: string;
  payment_status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export async function fetchInternalOrders(
  params: OrdersFilterParams = {},
): Promise<PaginatedResponse<InternalOrderRecord>> {
  const query = new URLSearchParams();
  if (params.branch_id) {
    query.set("branch_id", String(params.branch_id));
  }
  if (params.status) {
    query.set("status", params.status);
  }
  if (params.channel) {
    query.set("channel", params.channel);
  }
  if (params.payment_status) {
    query.set("payment_status", params.payment_status);
  }
  if (params.search) {
    query.set("search", params.search);
  }
  if (params.page) {
    query.set("page", String(params.page));
  }
  if (params.per_page) {
    query.set("per_page", String(params.per_page));
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<PaginatedResponse<InternalOrderRecord>>(
    `/api/operations/orders${suffix}`,
  );
}

export async function fetchOrderDetail(
  orderId: number,
): Promise<{ data: InternalOrderRecord }> {
  return bffFetch<{ data: InternalOrderRecord }>(
    `/api/operations/orders/${orderId}`,
  );
}

export async function createInternalOrder(
  payload: CreateInternalOrderPayload,
): Promise<{ data: InternalOrderRecord }> {
  return bffFetch<{ data: InternalOrderRecord }>("/api/operations/orders", {
    method: "POST",
    body: payload,
  });
}

export async function addOrderItemsRound(
  orderId: number,
  items: OrderItemInputPayload[],
): Promise<{ data: InternalOrderRecord }> {
  return bffFetch<{ data: InternalOrderRecord }>(
    `/api/operations/orders/${orderId}/items`,
    {
      method: "POST",
      body: { items },
    },
  );
}

export async function updateOrderStatus(
  orderId: number,
  status: OrderStatus,
  notes?: string,
): Promise<{ data: InternalOrderRecord }> {
  return bffFetch<{ data: InternalOrderRecord }>(
    `/api/operations/orders/${orderId}/status`,
    {
      method: "PATCH",
      body: { status, notes: notes || null },
    },
  );
}

export async function fetchKitchenOrders(
  branchId?: number,
): Promise<{ data: InternalOrderRecord[] }> {
  const suffix = branchId ? `?branch_id=${branchId}` : "";

  return bffFetch<{ data: InternalOrderRecord[] }>(
    `/api/operations/kitchen/orders${suffix}`,
  );
}

export async function updateKitchenItemStatus(
  orderItemId: number,
  kitchenStatus: KitchenItemStatus,
): Promise<{ data: InternalOrderRecord }> {
  return bffFetch<{ data: InternalOrderRecord }>(
    `/api/operations/kitchen/items/${orderItemId}/status`,
    {
      method: "PATCH",
      body: { kitchen_status: kitchenStatus },
    },
  );
}

export async function updateKitchenOrderStatus(
  orderId: number,
  status: "preparing" | "ready",
): Promise<{ data: InternalOrderRecord }> {
  return bffFetch<{ data: InternalOrderRecord }>(
    `/api/operations/kitchen/orders/${orderId}/status`,
    {
      method: "PATCH",
      body: { status },
    },
  );
}

export async function fetchReservations(params?: {
  branch_id?: number;
  date?: string;
  status?: string;
}): Promise<{ data: ReservationItem[] }> {
  const query = new URLSearchParams();
  if (params?.branch_id) {
    query.set("branch_id", String(params.branch_id));
  }
  if (params?.date) {
    query.set("date", params.date);
  }
  if (params?.status) {
    query.set("status", params.status);
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<{ data: ReservationItem[] }>(
    `/api/operations/reservations${suffix}`,
  );
}

export async function createInternalReservation(
  payload: CreateReservationPayload,
): Promise<{ data: ReservationItem }> {
  return bffFetch<{ data: ReservationItem }>("/api/operations/reservations", {
    method: "POST",
    body: payload,
  });
}

export async function updateReservationStatus(
  reservationId: number,
  status: ReservationStatus,
): Promise<{ data: ReservationItem }> {
  return bffFetch<{ data: ReservationItem }>(
    `/api/operations/reservations/${reservationId}/status`,
    {
      method: "PATCH",
      body: { status },
    },
  );
}

export async function fetchPublicReservationAvailability(
  branchSlug: string,
  date: string,
  partySize: number,
): Promise<{ data: ReservationAvailabilityData }> {
  const query = new URLSearchParams({
    date,
    party_size: String(partySize),
  });

  return bffFetch<{ data: ReservationAvailabilityData }>(
    `/api/public/branches/${encodeURIComponent(branchSlug)}/reservation-availability?${query.toString()}`,
  );
}

export async function createPublicReservation(
  payload: CreateReservationPayload,
): Promise<{ data: ReservationItem }> {
  return bffFetch<{ data: ReservationItem }>("/api/public/reservations", {
    method: "POST",
    body: payload,
  });
}
