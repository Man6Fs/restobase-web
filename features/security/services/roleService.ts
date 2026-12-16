import { bffFetch } from "@/lib/bff/client";
import type { PermissionGroup, RoleItem, SaveRolePayload } from "../types";

export async function fetchRoles(): Promise<{ data: RoleItem[] }> {
  return bffFetch<{ data: RoleItem[] }>("/api/security/roles");
}

export async function fetchPermissionGroups(): Promise<{
  data: PermissionGroup[];
}> {
  return bffFetch<{ data: PermissionGroup[] }>("/api/security/permissions");
}

export async function createRole(
  payload: SaveRolePayload,
): Promise<{ data: RoleItem }> {
  return bffFetch<{ data: RoleItem }>("/api/security/roles", {
    method: "POST",
    body: payload,
  });
}

export async function updateRole(
  roleId: number,
  payload: Partial<SaveRolePayload>,
): Promise<{ data: RoleItem }> {
  return bffFetch<{ data: RoleItem }>(`/api/security/roles/${roleId}`, {
    method: "PUT",
    body: payload,
  });
}

export async function deleteRole(roleId: number): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(`/api/security/roles/${roleId}`, {
    method: "DELETE",
  });
}
