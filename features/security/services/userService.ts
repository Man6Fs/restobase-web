import { bffFetch } from "@/lib/bff/client";
import type {
  AuthUser,
  CreateUserPayload,
  PaginatedResponse,
  UpdateUserPayload,
} from "../types";

export interface UsersQueryParams {
  search?: string;
  role?: string;
  is_active?: string;
  page?: number;
  per_page?: number;
}

export async function fetchUsers(
  params: UsersQueryParams = {},
): Promise<PaginatedResponse<AuthUser>> {
  const query = new URLSearchParams();
  if (params.search) {
    query.set("search", params.search);
  }
  if (params.role) {
    query.set("role", params.role);
  }
  if (params.is_active !== undefined && params.is_active !== "") {
    query.set("is_active", params.is_active);
  }
  if (params.page) {
    query.set("page", String(params.page));
  }
  if (params.per_page) {
    query.set("per_page", String(params.per_page));
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<PaginatedResponse<AuthUser>>(`/api/security/users${suffix}`);
}

export async function createUser(
  payload: CreateUserPayload,
): Promise<{ data: AuthUser }> {
  return bffFetch<{ data: AuthUser }>("/api/security/users", {
    method: "POST",
    body: payload,
  });
}

export async function updateUser(
  userId: number,
  payload: UpdateUserPayload,
): Promise<{ data: AuthUser }> {
  return bffFetch<{ data: AuthUser }>(`/api/security/users/${userId}`, {
    method: "PUT",
    body: payload,
  });
}

export async function toggleUserActive(
  userId: number,
): Promise<{ data: AuthUser }> {
  return bffFetch<{ data: AuthUser }>(
    `/api/security/users/${userId}/toggle-active`,
    { method: "PATCH" },
  );
}
