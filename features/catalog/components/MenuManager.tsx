"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Power, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  createCategory,
  createMenuItem,
  createModifierGroup,
  deactivateMenuItem,
  deleteCategory,
  deleteModifierGroup,
  fetchBranches,
  fetchCategories,
  fetchMenuItems,
  fetchModifierGroups,
  updateCategory,
  updateMenuItem,
  updateModifierGroup,
} from "../services/catalogService";
import type {
  BranchItem,
  MenuCategoryItem,
  MenuItemRecord,
  ModifierGroupItem,
} from "../types";

const DIETARY_TAG_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "recomendado", label: "Recomendado" },
  { key: "vegetariano", label: "Vegetariano" },
  { key: "vegano", label: "Vegano" },
  { key: "sin_gluten", label: "Sin gluten" },
  { key: "picante", label: "Picante" },
];

interface BranchPriceRow {
  branch_id: number;
  branch_name: string;
  price: string;
  is_available: boolean;
  daily_stock: string;
}

interface ItemFormState {
  menu_category_id: string;
  sku: string;
  name: string;
  short_description: string;
  description: string;
  base_price: string;
  image_url: string;
  dietary_tags: string[];
  is_featured: boolean;
  is_combo: boolean;
  sort_order: string;
  is_active: boolean;
  modifier_group_ids: number[];
  branch_prices: BranchPriceRow[];
}

interface CategoryFormState {
  name: string;
  description: string;
  sort_order: string;
  is_active: boolean;
}

interface ModifierFormState {
  name: string;
  description: string;
  selection_type: "single" | "multiple";
  is_required: boolean;
  min_selections: string;
  max_selections: string;
  is_active: boolean;
  options: Array<{ name: string; price_adjustment: string }>;
}

export function MenuManager() {
  const { can } = useAuth();
  const [activeTab, setActiveTab] = useState<"items" | "categories" | "modifiers">("items");

  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [categories, setCategories] = useState<MenuCategoryItem[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroupItem[]>([]);
  const [items, setItems] = useState<MenuItemRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [searchFilter, setSearchFilter] = useState("");

  // Modal de Plato
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRecord | null>(null);
  const [itemForm, setItemForm] = useState<ItemFormState | null>(null);
  const [itemFormError, setItemFormError] = useState<string | null>(null);
  const [savingItem, setSavingItem] = useState(false);

  // Modal de Categoría
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<MenuCategoryItem | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>({
    name: "",
    description: "",
    sort_order: "10",
    is_active: true,
  });
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);

  // Modal de Modificadores
  const [modifierModalOpen, setModifierModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ModifierGroupItem | null>(null);
  const [modifierForm, setModifierForm] = useState<ModifierFormState>({
    name: "",
    description: "",
    selection_type: "single",
    is_required: false,
    min_selections: "0",
    max_selections: "1",
    is_active: true,
    options: [{ name: "", price_adjustment: "0" }],
  });
  const [modifierError, setModifierError] = useState<string | null>(null);
  const [savingModifier, setSavingModifier] = useState(false);

  const canView = can("menu.view");
  const canCreate = can("menu.create");
  const canUpdate = can("menu.update");
  const canDelete = can("menu.delete");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadCatalog(): Promise<void> {
      try {
        const [branchesRes, categoriesRes, groupsRes, itemsRes] =
          await Promise.all([
            can("branches.view") ? fetchBranches() : Promise.resolve({ data: [] }),
            fetchCategories(),
            fetchModifierGroups(),
            fetchMenuItems({
              menu_category_id: categoryFilter ? Number(categoryFilter) : undefined,
              search: searchFilter || undefined,
            }),
          ]);

        if (cancelled) {
          return;
        }

        setBranches(branchesRes.data);
        setCategories(categoriesRes.data);
        setModifierGroups(groupsRes.data);
        setItems(itemsRes.data);
        setErrorMessage(null);
      } catch (error) {
        if (cancelled) {
          return;
        }
        setErrorMessage(
          error instanceof BffError
            ? error.message
            : "No se pudo cargar la carta y sus catálogos.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCatalog();

    return () => {
      cancelled = true;
    };
  }, [canView, can, categoryFilter, searchFilter, reloadTick]);

  function openCreateItem(): void {
    setEditingItem(null);
    setItemFormError(null);
    setItemForm({
      menu_category_id: categories[0] ? String(categories[0].id) : "",
      sku: "",
      name: "",
      short_description: "",
      description: "",
      base_price: "0.00",
      image_url: "",
      dietary_tags: [],
      is_featured: false,
      is_combo: false,
      sort_order: "10",
      is_active: true,
      modifier_group_ids: [],
      branch_prices: branches.map((b) => ({
        branch_id: b.id,
        branch_name: b.name,
        price: "0.00",
        is_available: true,
        daily_stock: "",
      })),
    });
    setItemModalOpen(true);
  }

  function openEditItem(item: MenuItemRecord): void {
    setEditingItem(item);
    setItemFormError(null);

    const priceMap = new Map(item.branch_prices.map((bp) => [bp.branch_id, bp]));
    const rows: BranchPriceRow[] = branches.map((b) => {
      const existing = priceMap.get(b.id);

      return {
        branch_id: b.id,
        branch_name: b.name,
        price: existing ? String(existing.price) : String(item.base_price),
        is_available: existing ? existing.is_available : true,
        daily_stock:
          existing && existing.daily_stock !== null
            ? String(existing.daily_stock)
            : "",
      };
    });

    setItemForm({
      menu_category_id: String(item.menu_category_id),
      sku: item.sku,
      name: item.name,
      short_description: item.short_description ?? "",
      description: item.description ?? "",
      base_price: String(item.base_price),
      image_url: item.image_url ?? "",
      dietary_tags: [...item.dietary_tags],
      is_featured: item.is_featured,
      is_combo: item.is_combo,
      sort_order: String(item.sort_order),
      is_active: item.is_active,
      modifier_group_ids: item.modifier_groups.map((g) => g.id),
      branch_prices: rows,
    });
    setItemModalOpen(true);
  }

  async function handleSaveItem(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!itemForm) {
      return;
    }

    setItemFormError(null);
    setSavingItem(true);

    const payload = {
      menu_category_id: Number(itemForm.menu_category_id),
      sku: itemForm.sku.trim(),
      name: itemForm.name.trim(),
      short_description: itemForm.short_description.trim() || null,
      description: itemForm.description.trim() || null,
      base_price: Number(itemForm.base_price),
      image_url: itemForm.image_url.trim() || null,
      dietary_tags: itemForm.dietary_tags,
      is_featured: itemForm.is_featured,
      is_combo: itemForm.is_combo,
      sort_order: Number(itemForm.sort_order) || 0,
      is_active: itemForm.is_active,
      modifier_group_ids: itemForm.modifier_group_ids,
      branch_prices: itemForm.branch_prices.map((row) => ({
        branch_id: row.branch_id,
        price: Number(row.price),
        is_available: row.is_available,
        daily_stock: row.daily_stock.trim() === "" ? null : Number(row.daily_stock),
      })),
    };

    try {
      if (editingItem) {
        await updateMenuItem(editingItem.id, payload);
      } else {
        await createMenuItem(payload);
      }
      setItemModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setItemFormError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar el producto.",
      );
    } finally {
      setSavingItem(false);
    }
  }

  async function handleDeactivateItem(item: MenuItemRecord): Promise<void> {
    setErrorMessage(null);
    try {
      await deactivateMenuItem(item.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo desactivar el producto.",
      );
    }
  }

  function openCategoryModal(category: MenuCategoryItem | null): void {
    setEditingCategory(category);
    setCategoryError(null);
    setCategoryForm(
      category
        ? {
            name: category.name,
            description: category.description ?? "",
            sort_order: String(category.sort_order),
            is_active: category.is_active,
          }
        : { name: "", description: "", sort_order: "10", is_active: true },
    );
    setCategoryModalOpen(true);
  }

  async function handleSaveCategory(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setCategoryError(null);
    setSavingCategory(true);

    const payload = {
      name: categoryForm.name.trim(),
      description: categoryForm.description.trim() || null,
      sort_order: Number(categoryForm.sort_order) || 0,
      is_active: categoryForm.is_active,
    };

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, payload);
      } else {
        await createCategory(payload);
      }
      setCategoryModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setCategoryError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar la categoría.",
      );
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleDeleteCategory(category: MenuCategoryItem): Promise<void> {
    setErrorMessage(null);
    try {
      await deleteCategory(category.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo eliminar la categoría.",
      );
    }
  }

  function openModifierModal(group: ModifierGroupItem | null): void {
    setEditingGroup(group);
    setModifierError(null);
    setModifierForm(
      group
        ? {
            name: group.name,
            description: group.description ?? "",
            selection_type: group.selection_type,
            is_required: group.is_required,
            min_selections: String(group.min_selections),
            max_selections: String(group.max_selections),
            is_active: group.is_active,
            options:
              group.options.length > 0
                ? group.options.map((o) => ({
                    name: o.name,
                    price_adjustment: String(o.price_adjustment),
                  }))
                : [{ name: "", price_adjustment: "0" }],
          }
        : {
            name: "",
            description: "",
            selection_type: "single",
            is_required: false,
            min_selections: "0",
            max_selections: "1",
            is_active: true,
            options: [{ name: "", price_adjustment: "0" }],
          },
    );
    setModifierModalOpen(true);
  }

  async function handleSaveModifier(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setModifierError(null);
    setSavingModifier(true);

    const payload = {
      name: modifierForm.name.trim(),
      description: modifierForm.description.trim() || null,
      selection_type: modifierForm.selection_type,
      is_required: modifierForm.is_required,
      min_selections: Number(modifierForm.min_selections) || 0,
      max_selections:
        modifierForm.selection_type === "single"
          ? 1
          : Math.max(Number(modifierForm.max_selections) || 1, 1),
      is_active: modifierForm.is_active,
      options: modifierForm.options.map((opt, idx) => ({
        name: opt.name.trim(),
        price_adjustment: Number(opt.price_adjustment) || 0,
        sort_order: (idx + 1) * 10,
        is_active: true,
      })),
    };

    try {
      if (editingGroup) {
        await updateModifierGroup(editingGroup.id, payload);
      } else {
        await createModifierGroup(payload);
      }
      setModifierModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setModifierError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar el grupo de modificadores.",
      );
    } finally {
      setSavingModifier(false);
    }
  }

  async function handleDeleteModifier(group: ModifierGroupItem): Promise<void> {
    setErrorMessage(null);
    try {
      await deleteModifierGroup(group.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo eliminar el grupo de modificadores.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para visualizar la carta y precios.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Carta y Precios</h1>
          <p className="text-sm text-muted-foreground">
            Administra platos, tarifario diferenciado por sede, categorías y
            modificadores.
          </p>
        </div>

        <div className="flex gap-2">
          {activeTab === "items" && canCreate && (
            <Button onClick={openCreateItem}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nuevo producto
            </Button>
          )}
          {activeTab === "categories" && canCreate && (
            <Button onClick={() => openCategoryModal(null)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nueva categoría
            </Button>
          )}
          {activeTab === "modifiers" && canCreate && (
            <Button onClick={() => openModifierModal(null)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nuevo grupo
            </Button>
          )}
        </div>
      </div>

      <div className="inline-flex rounded-lg border border-border bg-card p-1 text-sm">
        <button
          type="button"
          onClick={() => setActiveTab("items")}
          className={`rounded-md px-3.5 py-1.5 font-medium transition-colors ${
            activeTab === "items"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Productos ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("categories")}
          className={`rounded-md px-3.5 py-1.5 font-medium transition-colors ${
            activeTab === "categories"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Categorías ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("modifiers")}
          className={`rounded-md px-3.5 py-1.5 font-medium transition-colors ${
            activeTab === "modifiers"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Modificadores ({modifierGroups.length})
        </button>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {activeTab === "items" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setLoading(true);
                setSearchFilter(searchInput.trim());
              }}
              className="flex min-w-60 flex-1 items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Buscar por nombre o SKU..."
                  className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm"
                />
              </div>
              <Button type="submit" variant="secondary" size="sm">
                Buscar
              </Button>
            </form>

            <select
              value={categoryFilter}
              onChange={(event) => {
                setLoading(true);
                setCategoryFilter(event.target.value);
              }}
              className="rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground uppercase">
                <tr>
                  <th className="px-4 py-3 font-medium">Producto</th>
                  <th className="px-4 py-3 font-medium">Categoría</th>
                  <th className="px-4 py-3 font-medium">Precio base</th>
                  <th className="px-4 py-3 font-medium">Precios por sede</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  {(canUpdate || canDelete) && (
                    <th className="px-4 py-3 text-right font-medium">
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      Cargando carta...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      No hay productos registrados para los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {item.sku}
                          {item.is_featured ? " · Destacado" : ""}
                          {item.is_combo ? " · Combo" : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.category?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        S/ {item.base_price.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {item.branch_prices.map((bp) => (
                            <span
                              key={bp.branch_id}
                              className={`rounded-md px-2 py-0.5 text-xs ${
                                bp.is_available
                                  ? "bg-secondary text-secondary-foreground"
                                  : "bg-muted text-muted-foreground line-through"
                              }`}
                            >
                              {bp.branch_name ?? `Sede ${bp.branch_id}`}: S/{" "}
                              {bp.price.toFixed(2)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            item.is_active
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                              : "bg-destructive/15 text-destructive"
                          }`}
                        >
                          {item.is_active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            {canUpdate && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openEditItem(item)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {canDelete && item.is_active && (
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => void handleDeactivateItem(item)}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "categories" && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Orden</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Productos</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                {(canUpdate || canDelete) && (
                  <th className="px-4 py-3 text-right font-medium">Acciones</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs">
                    {cat.sort_order}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{cat.name}</p>
                    {cat.description && (
                      <p className="text-xs text-muted-foreground">
                        {cat.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">{cat.items_count ?? 0}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cat.is_active
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                          : "bg-destructive/15 text-destructive"
                      }`}
                    >
                      {cat.is_active ? "Activa" : "Inactiva"}
                    </span>
                  </td>
                  {(canUpdate || canDelete) && (
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {canUpdate && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openCategoryModal(cat)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={(cat.items_count ?? 0) > 0}
                            onClick={() => void handleDeleteCategory(cat)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "modifiers" && (
        <div className="grid gap-4 md:grid-cols-2">
          {modifierGroups.map((group) => (
            <div
              key={group.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{group.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {group.selection_type === "single"
                        ? "Selección única"
                        : `Selección múltiple (${group.min_selections} a ${group.max_selections})`}{" "}
                      · {group.is_required ? "Obligatorio" : "Opcional"}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      group.is_active
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                        : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {group.is_active ? "Activo" : "Inactivo"}
                  </span>
                </div>

                <ul className="mt-3 space-y-1 text-sm">
                  {group.options.map((opt, idx) => (
                    <li
                      key={opt.id ?? idx}
                      className="flex items-center justify-between rounded-md bg-muted/40 px-2.5 py-1 text-xs"
                    >
                      <span>{opt.name}</span>
                      <span className="font-mono">
                        + S/ {opt.price_adjustment.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {(canUpdate || canDelete) && (
                <div className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
                  {canUpdate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openModifierModal(group)}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Editar
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => void handleDeleteModifier(group)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {itemModalOpen && itemForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">
                {editingItem ? `Editar ${editingItem.name}` : "Nuevo producto"}
              </h2>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(event) => void handleSaveItem(event)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                {itemFormError && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {itemFormError}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Categoría</label>
                    <select
                      required
                      value={itemForm.menu_category_id}
                      onChange={(event) =>
                        setItemForm((prev) =>
                          prev
                            ? { ...prev, menu_category_id: event.target.value }
                            : prev,
                        )
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">SKU</label>
                    <input
                      type="text"
                      required
                      value={itemForm.sku}
                      onChange={(event) =>
                        setItemForm((prev) =>
                          prev ? { ...prev, sku: event.target.value } : prev,
                        )
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      Precio base (S/)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={itemForm.base_price}
                      onChange={(event) =>
                        setItemForm((prev) =>
                          prev
                            ? { ...prev, base_price: event.target.value }
                            : prev,
                        )
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      Nombre del plato o bebida
                    </label>
                    <input
                      type="text"
                      required
                      value={itemForm.name}
                      onChange={(event) =>
                        setItemForm((prev) =>
                          prev ? { ...prev, name: event.target.value } : prev,
                        )
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      URL de imagen (opcional)
                    </label>
                    <input
                      type="url"
                      value={itemForm.image_url}
                      onChange={(event) =>
                        setItemForm((prev) =>
                          prev
                            ? { ...prev, image_url: event.target.value }
                            : prev,
                        )
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-sm font-medium">
                    Descripción breve
                  </label>
                  <textarea
                    rows={2}
                    value={itemForm.short_description}
                    onChange={(event) =>
                      setItemForm((prev) =>
                        prev
                          ? { ...prev, short_description: event.target.value }
                          : prev,
                      )
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 rounded-lg border border-border p-3">
                    <p className="text-xs font-semibold uppercase">Etiquetas</p>
                    <div className="flex flex-wrap gap-3 text-sm">
                      {DIETARY_TAG_OPTIONS.map((tag) => (
                        <label key={tag.key} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={itemForm.dietary_tags.includes(tag.key)}
                            onChange={() =>
                              setItemForm((prev) => {
                                if (!prev) {
                                  return prev;
                                }
                                const exists = prev.dietary_tags.includes(tag.key);

                                return {
                                  ...prev,
                                  dietary_tags: exists
                                    ? prev.dietary_tags.filter((t) => t !== tag.key)
                                    : [...prev.dietary_tags, tag.key],
                                };
                              })
                            }
                          />
                          <span>{tag.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-lg border border-border p-3">
                    <p className="text-xs font-semibold uppercase">
                      Opciones de visibilidad
                    </p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={itemForm.is_featured}
                          onChange={(event) =>
                            setItemForm((prev) =>
                              prev
                                ? { ...prev, is_featured: event.target.checked }
                                : prev,
                            )
                          }
                        />
                        <span>Destacado</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={itemForm.is_combo}
                          onChange={(event) =>
                            setItemForm((prev) =>
                              prev
                                ? { ...prev, is_combo: event.target.checked }
                                : prev,
                            )
                          }
                        />
                        <span>Combo</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={itemForm.is_active}
                          onChange={(event) =>
                            setItemForm((prev) =>
                              prev
                                ? { ...prev, is_active: event.target.checked }
                                : prev,
                            )
                          }
                        />
                        <span>Activo</span>
                      </label>
                    </div>
                  </div>
                </div>

                {modifierGroups.length > 0 && (
                  <div className="space-y-2 rounded-lg border border-border p-3">
                    <p className="text-xs font-semibold uppercase">
                      Grupos de modificadores asociados
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {modifierGroups.map((group) => (
                        <label
                          key={group.id}
                          className="flex items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={itemForm.modifier_group_ids.includes(
                              group.id,
                            )}
                            onChange={() =>
                              setItemForm((prev) => {
                                if (!prev) {
                                  return prev;
                                }
                                const exists = prev.modifier_group_ids.includes(
                                  group.id,
                                );

                                return {
                                  ...prev,
                                  modifier_group_ids: exists
                                    ? prev.modifier_group_ids.filter(
                                        (id) => id !== group.id,
                                      )
                                    : [...prev.modifier_group_ids, group.id],
                                };
                              })
                            }
                          />
                          <span>{group.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {itemForm.branch_prices.length > 0 && (
                  <div className="space-y-2 rounded-lg border border-border p-3">
                    <p className="text-xs font-semibold uppercase">
                      Precio, disponibilidad y stock diario por sede
                    </p>
                    <div className="space-y-2">
                      {itemForm.branch_prices.map((row, idx) => (
                        <div
                          key={row.branch_id}
                          className="grid items-center gap-2 rounded-md bg-muted/40 p-2 sm:grid-cols-4"
                        >
                          <span className="text-sm font-medium">
                            {row.branch_name}
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={row.price}
                            onChange={(event) =>
                              setItemForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      branch_prices: prev.branch_prices.map(
                                        (r, i) =>
                                          i === idx
                                            ? { ...r, price: event.target.value }
                                            : r,
                                      ),
                                    }
                                  : prev,
                              )
                            }
                            placeholder="Precio"
                            className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                          />
                          <input
                            type="number"
                            min="0"
                            value={row.daily_stock}
                            onChange={(event) =>
                              setItemForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      branch_prices: prev.branch_prices.map(
                                        (r, i) =>
                                          i === idx
                                            ? {
                                                ...r,
                                                daily_stock: event.target.value,
                                              }
                                            : r,
                                      ),
                                    }
                                  : prev,
                              )
                            }
                            placeholder="Stock (ilimitado)"
                            className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                          />
                          <label className="flex items-center gap-2 text-xs font-medium">
                            <input
                              type="checkbox"
                              checked={row.is_available}
                              onChange={(event) =>
                                setItemForm((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        branch_prices: prev.branch_prices.map(
                                          (r, i) =>
                                            i === idx
                                              ? {
                                                  ...r,
                                                  is_available:
                                                    event.target.checked,
                                                }
                                              : r,
                                        ),
                                      }
                                    : prev,
                                )
                              }
                            />
                            <span>Disponible</span>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setItemModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingItem}>
                  {savingItem ? "Guardando..." : "Guardar producto"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingCategory ? "Editar categoría" : "Nueva categoría"}
              </h2>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {categoryError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {categoryError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSaveCategory(event)}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-sm font-medium">Nombre</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      name: event.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Descripción</label>
                <textarea
                  rows={2}
                  value={categoryForm.description}
                  onChange={(event) =>
                    setCategoryForm((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Orden</label>
                  <input
                    type="number"
                    min="0"
                    value={categoryForm.sort_order}
                    onChange={(event) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        sort_order: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <label className="flex items-end gap-2 pb-2 text-sm">
                  <input
                    type="checkbox"
                    checked={categoryForm.is_active}
                    onChange={(event) =>
                      setCategoryForm((prev) => ({
                        ...prev,
                        is_active: event.target.checked,
                      }))
                    }
                  />
                  <span>Activa</span>
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCategoryModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingCategory}>
                  {savingCategory ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modifierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">
                {editingGroup
                  ? "Editar grupo de modificadores"
                  : "Nuevo grupo de modificadores"}
              </h2>
              <button
                type="button"
                onClick={() => setModifierModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(event) => void handleSaveModifier(event)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                {modifierError && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {modifierError}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Nombre</label>
                    <input
                      type="text"
                      required
                      value={modifierForm.name}
                      onChange={(event) =>
                        setModifierForm((prev) => ({
                          ...prev,
                          name: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Tipo</label>
                    <select
                      value={modifierForm.selection_type}
                      onChange={(event) =>
                        setModifierForm((prev) => ({
                          ...prev,
                          selection_type: event.target.value as
                            | "single"
                            | "multiple",
                          max_selections:
                            event.target.value === "single"
                              ? "1"
                              : prev.max_selections,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="single">Selección única</option>
                      <option value="multiple">Selección múltiple</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Mínimo</label>
                    <input
                      type="number"
                      min="0"
                      value={modifierForm.min_selections}
                      onChange={(event) =>
                        setModifierForm((prev) => ({
                          ...prev,
                          min_selections: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Máximo</label>
                    <input
                      type="number"
                      min="1"
                      disabled={modifierForm.selection_type === "single"}
                      value={modifierForm.max_selections}
                      onChange={(event) =>
                        setModifierForm((prev) => ({
                          ...prev,
                          max_selections: event.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                    />
                  </div>
                  <label className="flex items-end gap-2 pb-2 text-sm">
                    <input
                      type="checkbox"
                      checked={modifierForm.is_required}
                      onChange={(event) =>
                        setModifierForm((prev) => ({
                          ...prev,
                          is_required: event.target.checked,
                        }))
                      }
                    />
                    <span>Obligatorio</span>
                  </label>
                </div>

                <div className="space-y-2 rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase">Opciones</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setModifierForm((prev) => ({
                          ...prev,
                          options: [
                            ...prev.options,
                            { name: "", price_adjustment: "0" },
                          ],
                        }))
                      }
                    >
                      Agregar opción
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {modifierForm.options.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          value={opt.name}
                          onChange={(event) =>
                            setModifierForm((prev) => ({
                              ...prev,
                              options: prev.options.map((item, i) =>
                                i === idx
                                  ? { ...item, name: event.target.value }
                                  : item,
                              ),
                            }))
                          }
                          placeholder="Nombre de opción"
                          className="flex-1 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          required
                          value={opt.price_adjustment}
                          onChange={(event) =>
                            setModifierForm((prev) => ({
                              ...prev,
                              options: prev.options.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      price_adjustment: event.target.value,
                                    }
                                  : item,
                              ),
                            }))
                          }
                          placeholder="+ S/"
                          className="w-28 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                        />
                        {modifierForm.options.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setModifierForm((prev) => ({
                                ...prev,
                                options: prev.options.filter(
                                  (_, i) => i !== idx,
                                ),
                              }))
                            }
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModifierModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingModifier}>
                  {savingModifier ? "Guardando..." : "Guardar grupo"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
