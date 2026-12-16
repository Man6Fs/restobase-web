import { bffFetch } from "@/lib/bff/client";
import type {
  BranchItem,
  MenuCategoryItem,
  MenuItemRecord,
  ModifierGroupItem,
  SaveBranchPayload,
  SaveMenuCategoryPayload,
  SaveMenuItemPayload,
  SaveModifierGroupPayload,
} from "../types";

export async function fetchBranches(): Promise<{ data: BranchItem[] }> {
  return bffFetch<{ data: BranchItem[] }>("/api/catalog/branches");
}

export async function createBranch(
  payload: SaveBranchPayload,
): Promise<{ data: BranchItem }> {
  return bffFetch<{ data: BranchItem }>("/api/catalog/branches", {
    method: "POST",
    body: payload,
  });
}

export async function updateBranch(
  branchId: number,
  payload: Partial<SaveBranchPayload>,
): Promise<{ data: BranchItem }> {
  return bffFetch<{ data: BranchItem }>(`/api/catalog/branches/${branchId}`, {
    method: "PUT",
    body: payload,
  });
}

export async function deactivateBranch(
  branchId: number,
): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(`/api/catalog/branches/${branchId}`, {
    method: "DELETE",
  });
}

export async function syncBranchMenuPrice(
  branchId: number,
  menuItemId: number,
  payload: { price: number; is_available: boolean; daily_stock: number | null },
): Promise<{ data: unknown }> {
  return bffFetch<{ data: unknown }>(
    `/api/catalog/branches/${branchId}/menu-items/${menuItemId}`,
    {
      method: "PUT",
      body: payload,
    },
  );
}

export async function fetchCategories(): Promise<{ data: MenuCategoryItem[] }> {
  return bffFetch<{ data: MenuCategoryItem[] }>("/api/catalog/categories");
}

export async function createCategory(
  payload: SaveMenuCategoryPayload,
): Promise<{ data: MenuCategoryItem }> {
  return bffFetch<{ data: MenuCategoryItem }>("/api/catalog/categories", {
    method: "POST",
    body: payload,
  });
}

export async function updateCategory(
  categoryId: number,
  payload: Partial<SaveMenuCategoryPayload>,
): Promise<{ data: MenuCategoryItem }> {
  return bffFetch<{ data: MenuCategoryItem }>(
    `/api/catalog/categories/${categoryId}`,
    {
      method: "PUT",
      body: payload,
    },
  );
}

export async function deleteCategory(
  categoryId: number,
): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(
    `/api/catalog/categories/${categoryId}`,
    { method: "DELETE" },
  );
}

export async function fetchModifierGroups(): Promise<{
  data: ModifierGroupItem[];
}> {
  return bffFetch<{ data: ModifierGroupItem[] }>(
    "/api/catalog/modifier-groups",
  );
}

export async function createModifierGroup(
  payload: SaveModifierGroupPayload,
): Promise<{ data: ModifierGroupItem }> {
  return bffFetch<{ data: ModifierGroupItem }>(
    "/api/catalog/modifier-groups",
    {
      method: "POST",
      body: payload,
    },
  );
}

export async function updateModifierGroup(
  groupId: number,
  payload: SaveModifierGroupPayload,
): Promise<{ data: ModifierGroupItem }> {
  return bffFetch<{ data: ModifierGroupItem }>(
    `/api/catalog/modifier-groups/${groupId}`,
    {
      method: "PUT",
      body: payload,
    },
  );
}

export async function deleteModifierGroup(
  groupId: number,
): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(
    `/api/catalog/modifier-groups/${groupId}`,
    { method: "DELETE" },
  );
}

export async function fetchMenuItems(params?: {
  menu_category_id?: number;
  search?: string;
}): Promise<{ data: MenuItemRecord[] }> {
  const query = new URLSearchParams();
  if (params?.menu_category_id) {
    query.set("menu_category_id", String(params.menu_category_id));
  }
  if (params?.search) {
    query.set("search", params.search);
  }
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return bffFetch<{ data: MenuItemRecord[] }>(`/api/catalog/items${suffix}`);
}

export async function createMenuItem(
  payload: SaveMenuItemPayload,
): Promise<{ data: MenuItemRecord }> {
  return bffFetch<{ data: MenuItemRecord }>("/api/catalog/items", {
    method: "POST",
    body: payload,
  });
}

export async function updateMenuItem(
  itemId: number,
  payload: Partial<SaveMenuItemPayload>,
): Promise<{ data: MenuItemRecord }> {
  return bffFetch<{ data: MenuItemRecord }>(`/api/catalog/items/${itemId}`, {
    method: "PUT",
    body: payload,
  });
}

export async function deactivateMenuItem(
  itemId: number,
): Promise<{ message: string }> {
  return bffFetch<{ message: string }>(`/api/catalog/items/${itemId}`, {
    method: "DELETE",
  });
}
