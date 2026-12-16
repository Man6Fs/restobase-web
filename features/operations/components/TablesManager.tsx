"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ClipboardList,
  Pencil,
  Plus,
  Power,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import { BffError } from "@/lib/bff/client";
import {
  createDiningTable,
  deactivateDiningTable,
  fetchDiningTables,
  updateDiningTable,
  updateDiningTableStatus,
} from "../services/operationsService";
import type { DiningTableItem, DiningTableStatus } from "../types";
import { ORDER_STATUS_LABELS, TABLE_STATUS_LABELS } from "../utils/labels";

interface ZoneGroup {
  zone: string;
  tables: DiningTableItem[];
}

interface TableFormState {
  branch_id: string;
  zone: string;
  code: string;
  name: string;
  capacity: string;
  is_active: boolean;
}

const STATUS_BADGE_STYLES: Record<DiningTableStatus, string> = {
  available: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  occupied: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
  reserved: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  cleaning: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
};

const STATUS_BORDER_STYLES: Record<DiningTableStatus, string> = {
  available: "border-emerald-500/30",
  occupied: "border-rose-500/40",
  reserved: "border-amber-500/40",
  cleaning: "border-sky-500/40",
};

export function TablesManager() {
  const { can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [tables, setTables] = useState<DiningTableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<DiningTableItem | null>(null);
  const [formState, setFormState] = useState<TableFormState>({
    branch_id: "",
    zone: "Salón Principal",
    code: "",
    name: "",
    capacity: "4",
    is_active: true,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canView = can("tables.view");
  const canCreate = can("tables.create");
  const canUpdate = can("tables.update");
  const canDelete = can("tables.delete");
  const canCreateOrder = can("orders.create");

  useEffect(() => {
    let cancelled = false;

    async function loadBranches(): Promise<void> {
      try {
        const res = await fetchPublicBranches();
        if (!cancelled) {
          setBranches(res.data);
        }
      } catch {
        // Mantiene lista vacía si falla.
      }
    }

    void loadBranches();

    return () => {
      cancelled = true;
    };
  }, []);

  const effectiveBranchId =
    selectedBranchId || (branches[0] ? String(branches[0].id) : "");

  useEffect(() => {
    if (!canView || !effectiveBranchId) {
      return;
    }

    let cancelled = false;

    async function loadTables(): Promise<void> {
      try {
        const res = await fetchDiningTables({
          branch_id: Number(effectiveBranchId),
          status: statusFilter || undefined,
        });
        if (cancelled) {
          return;
        }
        setTables(res.data);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo cargar el mapa de mesas.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadTables();

    return () => {
      cancelled = true;
    };
  }, [canView, effectiveBranchId, statusFilter, reloadTick]);

  const groupedByZone = useMemo<ZoneGroup[]>(() => {
    return tables.reduce<ZoneGroup[]>((groups, table) => {
      const idx = groups.findIndex((g) => g.zone === table.zone);
      if (idx === -1) {
        return [...groups, { zone: table.zone, tables: [table] }];
      }

      return groups.map((group, i) =>
        i === idx ? { ...group, tables: [...group.tables, table] } : group,
      );
    }, []);
  }, [tables]);

  function openCreateModal(): void {
    setEditingTable(null);
    setFormError(null);
    setFormState({
      branch_id: effectiveBranchId,
      zone: "Salón Principal",
      code: "",
      name: "",
      capacity: "4",
      is_active: true,
    });
    setModalOpen(true);
  }

  function openEditModal(table: DiningTableItem): void {
    setEditingTable(table);
    setFormError(null);
    setFormState({
      branch_id: String(table.branch_id),
      zone: table.zone,
      code: table.code,
      name: table.name,
      capacity: String(table.capacity),
      is_active: table.is_active,
    });
    setModalOpen(true);
  }

  async function handleSaveTable(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      if (editingTable) {
        await updateDiningTable(editingTable.id, {
          zone: formState.zone.trim(),
          code: formState.code.trim(),
          name: formState.name.trim(),
          capacity: Number(formState.capacity) || 4,
          is_active: formState.is_active,
        });
      } else {
        await createDiningTable({
          branch_id: Number(formState.branch_id),
          zone: formState.zone.trim(),
          code: formState.code.trim(),
          name: formState.name.trim(),
          capacity: Number(formState.capacity) || 4,
          is_active: formState.is_active,
        });
      }

      setModalOpen(false);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setFormError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar la mesa.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatus(
    table: DiningTableItem,
    nextStatus: DiningTableStatus,
  ): Promise<void> {
    setErrorMessage(null);
    try {
      await updateDiningTableStatus(table.id, nextStatus);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo cambiar el estado de la mesa.",
      );
    }
  }

  async function handleDeactivate(table: DiningTableItem): Promise<void> {
    setErrorMessage(null);
    try {
      await deactivateDiningTable(table.id);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo desactivar la mesa.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para visualizar la gestión de mesas.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mesas y Salón</h1>
          <p className="text-sm text-muted-foreground">
            Control de ocupación en tiempo real, cuentas abiertas por mesa y
            distribución por zonas.
          </p>
        </div>

        {canCreate && (
          <Button onClick={openCreateModal} disabled={!effectiveBranchId}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva mesa
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <select
          value={effectiveBranchId}
          onChange={(event) => {
            setLoading(true);
            setSelectedBranchId(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {branches.map((branch) => (
            <option key={branch.id} value={String(branch.id)}>
              {branch.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => {
            setLoading(true);
            setStatusFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="available">Libres</option>
          <option value="occupied">Ocupadas</option>
          <option value="reserved">Reservadas</option>
          <option value="cleaning">En limpieza</option>
        </select>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Cargando mapa de mesas...
        </div>
      ) : groupedByZone.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No hay mesas registradas para los filtros seleccionados.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByZone.map((group) => (
            <section key={group.zone} className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {group.zone} ({group.tables.length})
              </h2>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.tables.map((table) => (
                  <div
                    key={table.id}
                    className={`flex flex-col justify-between rounded-xl border-2 bg-card p-4 shadow-xs ${
                      table.is_active
                        ? STATUS_BORDER_STYLES[table.status]
                        : "border-border opacity-60"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <UtensilsCrossed className="h-4 w-4 text-primary" />
                          <div>
                            <p className="font-bold">{table.name}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {table.code}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE_STYLES[table.status]
                          }`}
                        >
                          {TABLE_STATUS_LABELS[table.status]}
                        </span>
                      </div>

                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Users className="h-3.5 w-3.5" />
                        <span>Capacidad: {table.capacity} personas</span>
                      </p>

                      {table.active_order && (
                        <div className="rounded-lg bg-muted/60 p-2.5 text-xs">
                          <div className="flex items-center justify-between font-semibold">
                            <span className="font-mono">
                              {table.active_order.code}
                            </span>
                            <span>S/ {table.active_order.total.toFixed(2)}</span>
                          </div>
                          <p className="mt-0.5 text-muted-foreground">
                            {ORDER_STATUS_LABELS[table.active_order.status]} ·{" "}
                            {table.active_order.customer_name}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 space-y-2 border-t border-border pt-3">
                      {table.active_order ? (
                        <Link
                          href={`/cpanel/operacion/pedidos?orderId=${table.active_order.id}`}
                          className="flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                        >
                          <ClipboardList className="h-3.5 w-3.5" />
                          <span>Ver cuenta / Agregar ronda</span>
                        </Link>
                      ) : (
                        table.is_active &&
                        canCreateOrder && (
                          <Link
                            href={`/cpanel/operacion/pedidos?newTableId=${table.id}&branchId=${table.branch_id}`}
                            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Abrir pedido en mesa</span>
                          </Link>
                        )
                      )}

                      <div className="flex items-center justify-between gap-1.5">
                        {canUpdate && table.is_active && (
                          <div className="flex gap-1">
                            {table.status !== "available" &&
                              !table.active_order && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    void handleQuickStatus(table, "available")
                                  }
                                >
                                  Liberar
                                </Button>
                              )}
                            {table.status === "available" && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  void handleQuickStatus(table, "cleaning")
                                }
                              >
                                Limpieza
                              </Button>
                            )}
                          </div>
                        )}

                        <div className="ml-auto flex gap-1">
                          {canUpdate && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(table)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {canDelete && table.is_active && (
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={Boolean(table.active_order)}
                              onClick={() => void handleDeactivate(table)}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingTable ? `Editar ${editingTable.name}` : "Nueva mesa"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSaveTable(event)}
              className="space-y-4"
            >
              {!editingTable && (
                <div className="space-y-1">
                  <label className="text-sm font-medium">Sede</label>
                  <select
                    required
                    value={formState.branch_id}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        branch_id: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {branches.map((branch) => (
                      <option key={branch.id} value={String(branch.id)}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium">Código</label>
                  <input
                    type="text"
                    required
                    value={formState.code}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        code: event.target.value,
                      }))
                    }
                    placeholder="M-05"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Capacidad</label>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    required
                    value={formState.capacity}
                    onChange={(event) =>
                      setFormState((prev) => ({
                        ...prev,
                        capacity: event.target.value,
                      }))
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Nombre visible</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Mesa 5"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium">Zona / Ambiente</label>
                <input
                  type="text"
                  required
                  value={formState.zone}
                  onChange={(event) =>
                    setFormState((prev) => ({
                      ...prev,
                      zone: event.target.value,
                    }))
                  }
                  placeholder="Salón Principal, Terraza, VIP..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Guardando..." : "Guardar mesa"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
