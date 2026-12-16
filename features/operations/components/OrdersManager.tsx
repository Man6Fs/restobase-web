"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  Eye,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import {
  fetchPublicBranchMenu,
  fetchPublicBranches,
} from "@/features/public-portal/services/publicPortalService";
import type {
  PublicBranchMenuData,
  PublicMenuItem,
} from "@/features/public-portal/types";
import { useAuth } from "@/features/security/components/AuthProvider";
import type { PaginationMeta } from "@/features/security/types";
import { BffError } from "@/lib/bff/client";
import {
  addOrderItemsRound,
  createInternalOrder,
  fetchDiningTables,
  fetchInternalOrders,
  fetchOrderDetail,
  updateOrderStatus,
} from "../services/operationsService";
import type {
  DiningTableItem,
  InternalOrderRecord,
  OrderStatus,
} from "../types";
import {
  FULFILLMENT_LABELS,
  KITCHEN_STATUS_LABELS,
  ORDER_CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
} from "../utils/labels";

interface DraftOrderLine {
  menuItem: PublicMenuItem;
  quantity: number;
  modifierOptionIds: number[];
  notes: string;
}

const ORDER_STATUS_BADGES: Record<OrderStatus, string> = {
  pending_whatsapp: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  pending_payment: "bg-orange-500/15 text-orange-700 dark:text-orange-400",
  confirmed: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  preparing: "bg-purple-500/15 text-purple-700 dark:text-purple-400",
  ready: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  delivered: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/15 text-destructive",
};

function defaultRequiredOptionsFor(item: PublicMenuItem): number[] {
  return item.modifier_groups.reduce<number[]>((acc, group) => {
    if (group.is_required && group.options[0]) {
      return [...acc, group.options[0].id];
    }

    return acc;
  }, []);
}

export function OrdersManager() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get("orderId");
  const initialTableId = searchParams.get("newTableId");
  const initialBranchId = searchParams.get("branchId");

  const { can } = useAuth();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [orders, setOrders] = useState<InternalOrderRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [branchFilter, setBranchFilter] = useState<string>(initialBranchId ?? "");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [channelFilter, setChannelFilter] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [page, setPage] = useState(1);

  // Detalle de pedido
  const [detailOrder, setDetailOrder] = useState<InternalOrderRecord | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modal de creación de pedido / nueva ronda
  const [composerMode, setComposerMode] = useState<"create" | "round" | null>(
    initialTableId ? "create" : null,
  );
  const [composerBranchId, setComposerBranchId] = useState<string>(
    initialBranchId ?? "",
  );
  const [composerFulfillment, setComposerFulfillment] = useState<
    "dine_in" | "pickup" | "delivery"
  >(initialTableId ? "dine_in" : "dine_in");
  const [composerTableId, setComposerTableId] = useState<string>(
    initialTableId ?? "",
  );
  const [composerCustomerName, setComposerCustomerName] = useState("");
  const [composerCustomerPhone, setComposerCustomerPhone] = useState("");
  const [composerDeliveryAddress, setComposerDeliveryAddress] = useState("");
  const [composerNotes, setComposerNotes] = useState("");
  const [composerMenu, setComposerMenu] = useState<PublicBranchMenuData | null>(
    null,
  );
  const [composerTables, setComposerTables] = useState<DiningTableItem[]>([]);
  const [draftLines, setDraftLines] = useState<DraftOrderLine[]>([]);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [savingComposer, setSavingComposer] = useState(false);

  const canView = can("orders.view");
  const canCreate = can("orders.create");
  const canUpdate = can("orders.update");
  const canCancel = can("orders.cancel");
  const canViewTables = can("tables.view");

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

    async function loadOrders(): Promise<void> {
      try {
        const res = await fetchInternalOrders({
          branch_id: branchFilter ? Number(branchFilter) : undefined,
          status: statusFilter || undefined,
          channel: channelFilter || undefined,
          search: searchFilter || undefined,
          page,
          per_page: 12,
        });

        if (cancelled) {
          return;
        }
        setOrders(res.data);
        setMeta(res.meta);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo cargar la bandeja de pedidos.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [
    canView,
    branchFilter,
    statusFilter,
    channelFilter,
    searchFilter,
    page,
    reloadTick,
  ]);

  useEffect(() => {
    if (!canView || !initialOrderId) {
      return;
    }

    let cancelled = false;

    async function openInitialDetail(): Promise<void> {
      try {
        const res = await fetchOrderDetail(Number(initialOrderId));
        if (!cancelled) {
          setDetailOrder(res.data);
        }
      } catch {
        // Si no existe, se ignora.
      }
    }

    void openInitialDetail();

    return () => {
      cancelled = true;
    };
  }, [canView, initialOrderId]);

  const effectiveComposerBranchId =
    composerMode === "round" && detailOrder
      ? String(detailOrder.branch_id)
      : composerBranchId || (branches[0] ? String(branches[0].id) : "");

  const selectedComposerBranch = branches.find(
    (b) => String(b.id) === effectiveComposerBranchId,
  );

  useEffect(() => {
    if (!composerMode || !selectedComposerBranch) {
      return;
    }

    const branchSlug = selectedComposerBranch.slug;
    const branchId = selectedComposerBranch.id;
    let cancelled = false;

    async function loadComposerResources(): Promise<void> {
      try {
        const [menuRes, tablesRes] = await Promise.all([
          fetchPublicBranchMenu(branchSlug),
          canViewTables
            ? fetchDiningTables({ branch_id: branchId })
            : Promise.resolve({ data: [] }),
        ]);

        if (cancelled) {
          return;
        }
        setComposerMenu(menuRes.data);
        setComposerTables(tablesRes.data);
      } catch {
        if (!cancelled) {
          setComposerError("No se pudo cargar la carta de la sede seleccionada.");
        }
      }
    }

    void loadComposerResources();

    return () => {
      cancelled = true;
    };
  }, [composerMode, selectedComposerBranch, canViewTables]);

  async function openOrderDetail(orderId: number): Promise<void> {
    setDetailLoading(true);
    setActionError(null);
    try {
      const res = await fetchOrderDetail(orderId);
      setDetailOrder(res.data);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo abrir el detalle del pedido.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleStatusTransition(
    orderId: number,
    nextStatus: OrderStatus,
  ): Promise<void> {
    setActionError(null);
    try {
      const res = await updateOrderStatus(orderId, nextStatus);
      setDetailOrder(res.data);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setActionError(
        error instanceof BffError
          ? error.message
          : "No fue posible cambiar el estado del pedido.",
      );
    }
  }

  function openNewOrderModal(): void {
    setComposerMode("create");
    setComposerBranchId(branchFilter || (branches[0] ? String(branches[0].id) : ""));
    setComposerFulfillment("dine_in");
    setComposerTableId("");
    setComposerCustomerName("");
    setComposerCustomerPhone("");
    setComposerDeliveryAddress("");
    setComposerNotes("");
    setDraftLines([]);
    setComposerError(null);
  }

  function openAddRoundModal(): void {
    if (!detailOrder) {
      return;
    }
    setComposerMode("round");
    setComposerBranchId(String(detailOrder.branch_id));
    setDraftLines([]);
    setComposerError(null);
  }

  function addMenuItemToDraft(item: PublicMenuItem): void {
    setDraftLines((prev) => {
      const existing = prev.find((l) => l.menuItem.id === item.id);
      if (existing) {
        return prev.map((l) =>
          l.menuItem.id === item.id
            ? { ...l, quantity: Math.min(50, l.quantity + 1) }
            : l,
        );
      }

      return [
        ...prev,
        {
          menuItem: item,
          quantity: 1,
          modifierOptionIds: defaultRequiredOptionsFor(item),
          notes: "",
        },
      ];
    });
  }

  function updateDraftQuantity(menuItemId: number, nextQty: number): void {
    setDraftLines((prev) =>
      nextQty <= 0
        ? prev.filter((l) => l.menuItem.id !== menuItemId)
        : prev.map((l) =>
            l.menuItem.id === menuItemId ? { ...l, quantity: nextQty } : l,
          ),
    );
  }

  function calculateDraftTotal(): number {
    return (
      Math.round(
        draftLines.reduce((acc, line) => {
          const modsTotal = line.menuItem.modifier_groups.reduce((mSum, g) => {
            return (
              mSum +
              g.options
                .filter((o) => line.modifierOptionIds.includes(o.id))
                .reduce((oSum, o) => oSum + o.price_adjustment, 0)
            );
          }, 0);

          return acc + (line.menuItem.price + modsTotal) * line.quantity;
        }, 0) * 100,
      ) / 100
    );
  }

  async function handleSubmitComposer(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (draftLines.length === 0) {
      setComposerError("Agrega al menos un producto a la comanda.");

      return;
    }

    setComposerError(null);
    setSavingComposer(true);

    const itemsPayload = draftLines.map((line) => ({
      menu_item_id: line.menuItem.id,
      quantity: line.quantity,
      modifier_option_ids: line.modifierOptionIds,
      notes: line.notes.trim() || null,
    }));

    try {
      if (composerMode === "round" && detailOrder) {
        const res = await addOrderItemsRound(detailOrder.id, itemsPayload);
        setDetailOrder(res.data);
      } else {
        const res = await createInternalOrder({
          branch_id: Number(effectiveComposerBranchId),
          fulfillment_type: composerFulfillment,
          dining_table_id:
            composerFulfillment === "dine_in" && composerTableId
              ? Number(composerTableId)
              : null,
          customer_name: composerCustomerName.trim() || null,
          customer_phone: composerCustomerPhone.trim() || null,
          delivery_address:
            composerFulfillment === "delivery"
              ? composerDeliveryAddress.trim()
              : null,
          notes: composerNotes.trim() || null,
          items: itemsPayload,
        });
        setDetailOrder(res.data);
      }

      setComposerMode(null);
      setDraftLines([]);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setComposerError(
        error instanceof BffError
          ? error.message
          : "No fue posible guardar la comanda.",
      );
    } finally {
      setSavingComposer(false);
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para consultar pedidos.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pedidos</h1>
          <p className="text-sm text-muted-foreground">
            Bandeja unificada de pedidos web, WhatsApp, salón, recojo y
            delivery.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setLoading(true);
              setReloadTick((prev) => prev + 1);
            }}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Actualizar
          </Button>
          {canCreate && (
            <Button onClick={openNewOrderModal}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nuevo pedido
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setLoading(true);
            setSearchFilter(searchInput.trim());
          }}
          className="flex min-w-56 flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Código ORD-... o cliente"
              className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 text-sm"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Buscar
          </Button>
        </form>

        <select
          value={branchFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setBranchFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todas las sedes</option>
          {branches.map((branch) => (
            <option key={branch.id} value={String(branch.id)}>
              {branch.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setStatusFilter(event.target.value);
          }}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={channelFilter}
          onChange={(event) => {
            setPage(1);
            setLoading(true);
            setChannelFilter(event.target.value);
          }}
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

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Pedido</th>
              <th className="px-4 py-3 font-medium">Sede / Mesa</th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Canal</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Total</th>
              <th className="px-4 py-3 text-right font-medium">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Cargando pedidos...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No hay pedidos para los filtros seleccionados.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-bold">{order.code}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {order.created_at
                        ? new Date(order.created_at).toLocaleString("es-PE")
                        : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{order.branch?.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.dining_table
                        ? `${order.dining_table.name} (${order.dining_table.zone})`
                        : FULFILLMENT_LABELS[order.fulfillment_type]}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{order.customer_name}</p>
                    {order.customer_phone && (
                      <p className="text-xs text-muted-foreground">
                        {order.customer_phone}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {ORDER_CHANNEL_LABELS[order.channel] ?? order.channel}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        ORDER_STATUS_BADGES[order.status]
                      }`}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    S/ {order.total.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={detailLoading}
                      onClick={() => void openOrderDetail(order.id)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Página {meta.current_page} de {meta.last_page} ({meta.total}{" "}
            pedidos)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page <= 1}
              onClick={() => {
                setLoading(true);
                setPage((prev) => Math.max(prev - 1, 1));
              }}
            >
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => {
                setLoading(true);
                setPage((prev) => prev + 1);
              }}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      {/* Modal de Detalle de Pedido */}
      {detailOrder && !composerMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-start justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="font-mono text-lg font-bold">
                  {detailOrder.code}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {detailOrder.branch?.name} ·{" "}
                  {detailOrder.dining_table
                    ? `${detailOrder.dining_table.name} (${detailOrder.dining_table.zone})`
                    : FULFILLMENT_LABELS[detailOrder.fulfillment_type]}{" "}
                  · {ORDER_CHANNEL_LABELS[detailOrder.channel]}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {actionError && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {actionError}
                </div>
              )}

              <div className="grid gap-3 rounded-lg bg-muted/50 p-3.5 text-xs sm:grid-cols-2">
                <p>
                  <span className="font-semibold">Cliente:</span>{" "}
                  {detailOrder.customer_name}
                </p>
                <p>
                  <span className="font-semibold">Teléfono:</span>{" "}
                  {detailOrder.customer_phone ?? "—"}
                </p>
                <p>
                  <span className="font-semibold">Estado:</span>{" "}
                  {ORDER_STATUS_LABELS[detailOrder.status]}
                </p>
                <p>
                  <span className="font-semibold">Pago:</span>{" "}
                  {detailOrder.payment_status}
                </p>
                {detailOrder.delivery_address && (
                  <p className="sm:col-span-2">
                    <span className="font-semibold">Dirección:</span>{" "}
                    {detailOrder.delivery_address}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    Ítems de la comanda ({detailOrder.items.length})
                  </h3>
                  {canUpdate &&
                    detailOrder.payment_status !== "paid" &&
                    !["delivered", "cancelled"].includes(detailOrder.status) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={openAddRoundModal}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" />
                        Agregar ronda
                      </Button>
                    )}
                </div>

                <div className="divide-y divide-border rounded-lg border border-border">
                  {detailOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium">
                          <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                            R{item.round_number}
                          </span>
                          {item.quantity}x {item.item_name}
                        </p>
                        {item.selected_modifiers.length > 0 && (
                          <p className="text-xs text-muted-foreground">
                            {item.selected_modifiers
                              .map((m) => m.option_name)
                              .join(", ")}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs italic text-muted-foreground">
                            Nota: {item.notes}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">
                          S/ {item.line_total.toFixed(2)}
                        </p>
                        <span className="text-[11px] text-muted-foreground">
                          Cocina: {KITCHEN_STATUS_LABELS[item.kitchen_status]}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3 text-sm font-bold">
                <span>Total (incl. IGV {detailOrder.tax_rate}%)</span>
                <span>S/ {detailOrder.total.toFixed(2)}</span>
              </div>

              {detailOrder.status_histories &&
                detailOrder.status_histories.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                      Trazabilidad
                    </h3>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {detailOrder.status_histories.map((h) => (
                        <li key={h.id}>
                          <span className="font-mono">
                            {new Date(h.created_at).toLocaleTimeString("es-PE")}
                          </span>{" "}
                          —{" "}
                          <span className="font-medium text-foreground">
                            {h.to_status}
                          </span>{" "}
                          {h.user_name ? `(${h.user_name})` : ""}
                          {h.notes ? `: ${h.notes}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-6 py-4">
              <div className="flex flex-wrap gap-2">
                {canUpdate &&
                  ["pending_whatsapp", "pending_payment"].includes(
                    detailOrder.status,
                  ) && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        void handleStatusTransition(detailOrder.id, "confirmed")
                      }
                    >
                      Confirmar pedido
                    </Button>
                  )}

                {canUpdate && detailOrder.status === "confirmed" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      void handleStatusTransition(detailOrder.id, "preparing")
                    }
                  >
                    Pasar a cocina
                  </Button>
                )}

                {canUpdate &&
                  ["confirmed", "preparing"].includes(detailOrder.status) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void handleStatusTransition(detailOrder.id, "ready")
                      }
                    >
                      Marcar listo
                    </Button>
                  )}

                {canUpdate && detailOrder.status === "ready" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() =>
                      void handleStatusTransition(detailOrder.id, "delivered")
                    }
                  >
                    Marcar entregado
                  </Button>
                )}

                {can("cash_registers.collect") &&
                  detailOrder.status !== "cancelled" &&
                  detailOrder.payment_status !== "paid" && (
                    <Link
                      href="/cpanel/finanzas/caja"
                      className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Cobrar en caja
                    </Link>
                  )}

                {canCancel &&
                  !["delivered", "cancelled"].includes(detailOrder.status) && (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        void handleStatusTransition(detailOrder.id, "cancelled")
                      }
                    >
                      Anular
                    </Button>
                  )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDetailOrder(null)}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Toma de Pedido / Nueva Ronda */}
      {composerMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">
                {composerMode === "round" && detailOrder
                  ? `Agregar nueva ronda — ${detailOrder.code}`
                  : "Nuevo pedido interno"}
              </h2>
              <button
                type="button"
                onClick={() => setComposerMode(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(event) => void handleSubmitComposer(event)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="grid flex-1 gap-6 overflow-y-auto p-6 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-7">
                  {composerError && (
                    <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                      {composerError}
                    </div>
                  )}

                  {composerMode === "create" && (
                    <div className="grid gap-3 rounded-lg border border-border p-3.5 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label className="text-xs font-medium">Sede</label>
                        <select
                          value={effectiveComposerBranchId}
                          onChange={(event) => {
                            setComposerBranchId(event.target.value);
                            setComposerTableId("");
                            setDraftLines([]);
                          }}
                          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                        >
                          {branches.map((branch) => (
                            <option key={branch.id} value={String(branch.id)}>
                              {branch.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium">Modalidad</label>
                        <select
                          value={composerFulfillment}
                          onChange={(event) =>
                            setComposerFulfillment(
                              event.target.value as
                                | "dine_in"
                                | "pickup"
                                | "delivery",
                            )
                          }
                          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                        >
                          <option value="dine_in">Salón (Mesa)</option>
                          <option value="pickup">Recojo / Mostrador</option>
                          <option value="delivery">Delivery</option>
                        </select>
                      </div>

                      {composerFulfillment === "dine_in" && (
                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-xs font-medium">
                            Mesa disponible
                          </label>
                          <select
                            required
                            value={composerTableId}
                            onChange={(event) =>
                              setComposerTableId(event.target.value)
                            }
                            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                          >
                            <option value="">Selecciona una mesa...</option>
                            {composerTables
                              .filter((t) => t.is_active && !t.active_order)
                              .map((table) => (
                                <option key={table.id} value={String(table.id)}>
                                  {table.name} — {table.zone} (Cap.{" "}
                                  {table.capacity})
                                </option>
                              ))}
                          </select>
                        </div>
                      )}

                      <input
                        type="text"
                        value={composerCustomerName}
                        onChange={(event) =>
                          setComposerCustomerName(event.target.value)
                        }
                        placeholder="Cliente (opcional en salón)"
                        className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                      />
                      <input
                        type="text"
                        value={composerCustomerPhone}
                        onChange={(event) =>
                          setComposerCustomerPhone(event.target.value)
                        }
                        placeholder="Teléfono (opcional)"
                        className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                      />

                      {composerFulfillment === "delivery" && (
                        <input
                          type="text"
                          required
                          value={composerDeliveryAddress}
                          onChange={(event) =>
                            setComposerDeliveryAddress(event.target.value)
                          }
                          placeholder="Dirección de delivery *"
                          className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm sm:col-span-2"
                        />
                      )}

                      <input
                        type="text"
                        value={composerNotes}
                        onChange={(event) =>
                          setComposerNotes(event.target.value)
                        }
                        placeholder="Observación general (opcional)"
                        className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm sm:col-span-2"
                      />
                    </div>
                  )}

                  <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase text-muted-foreground">
                      Carta disponible en sede
                    </h3>
                    {composerMenu?.categories.map((cat) => (
                      <div key={cat.id} className="space-y-1.5">
                        <p className="text-xs font-semibold">{cat.name}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {cat.items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => addMenuItemToDraft(item)}
                              className="flex items-center justify-between rounded-lg border border-border p-2.5 text-left text-xs transition-colors hover:bg-accent"
                            >
                              <span className="font-medium">{item.name}</span>
                              <span className="ml-2 shrink-0 font-mono font-semibold">
                                S/ {item.price.toFixed(2)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-border bg-muted/30 p-4 lg:col-span-5">
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">
                      Resumen de comanda ({draftLines.length})
                    </h3>

                    {draftLines.length === 0 ? (
                      <p className="py-8 text-center text-xs text-muted-foreground">
                        Haz clic en los platos de la carta para agregarlos.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {draftLines.map((line) => (
                          <div
                            key={line.menuItem.id}
                            className="space-y-1.5 rounded-lg border border-border bg-card p-2.5 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold">
                                {line.menuItem.name}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraftQuantity(line.menuItem.id, 0)
                                }
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {line.menuItem.modifier_groups.map((group) => (
                              <div key={group.id} className="space-y-1">
                                <p className="text-[11px] font-medium text-muted-foreground">
                                  {group.name}
                                  {group.is_required ? " *" : ""}
                                </p>
                                <div className="flex flex-wrap gap-1">
                                  {group.options.map((opt) => {
                                    const active =
                                      line.modifierOptionIds.includes(opt.id);

                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() =>
                                          setDraftLines((prev) =>
                                            prev.map((d) => {
                                              if (
                                                d.menuItem.id !==
                                                line.menuItem.id
                                              ) {
                                                return d;
                                              }
                                              const groupIds =
                                                group.options.map((o) => o.id);
                                              if (
                                                group.selection_type ===
                                                "single"
                                              ) {
                                                return {
                                                  ...d,
                                                  modifierOptionIds: [
                                                    ...d.modifierOptionIds.filter(
                                                      (id) =>
                                                        !groupIds.includes(id),
                                                    ),
                                                    opt.id,
                                                  ],
                                                };
                                              }
                                              const exists =
                                                d.modifierOptionIds.includes(
                                                  opt.id,
                                                );

                                              return {
                                                ...d,
                                                modifierOptionIds: exists
                                                  ? d.modifierOptionIds.filter(
                                                      (id) => id !== opt.id,
                                                    )
                                                  : [
                                                      ...d.modifierOptionIds,
                                                      opt.id,
                                                    ],
                                              };
                                            }),
                                          )
                                        }
                                        className={`rounded px-2 py-0.5 text-[10px] ${
                                          active
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-muted text-muted-foreground"
                                        }`}
                                      >
                                        {opt.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}

                            <div className="flex items-center justify-between pt-1">
                              <div className="inline-flex items-center gap-1.5 rounded border border-border px-1.5 py-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDraftQuantity(
                                      line.menuItem.id,
                                      line.quantity - 1,
                                    )
                                  }
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="min-w-4 text-center font-semibold">
                                  {line.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDraftQuantity(
                                      line.menuItem.id,
                                      line.quantity + 1,
                                    )
                                  }
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="font-mono font-semibold">
                                S/{" "}
                                {(line.menuItem.price * line.quantity).toFixed(
                                  2,
                                )}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-3 border-t border-border pt-3">
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span>Subtotal comanda</span>
                      <span>S/ {calculateDraftTotal().toFixed(2)}</span>
                    </div>
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={savingComposer || draftLines.length === 0}
                    >
                      {savingComposer
                        ? "Enviando a cocina..."
                        : composerMode === "round"
                          ? "Agregar ronda"
                          : "Confirmar y enviar a cocina"}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
