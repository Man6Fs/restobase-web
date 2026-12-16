"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowDownCircle,
  Ban,
  CheckCircle2,
  CreditCard,
  Eye,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BranchItem } from "@/features/catalog/types";
import { fetchInternalOrders } from "@/features/operations/services/operationsService";
import type { InternalOrderRecord } from "@/features/operations/types";
import {
  FULFILLMENT_LABELS,
  ORDER_STATUS_LABELS,
} from "@/features/operations/utils/labels";
import { fetchPublicBranches } from "@/features/public-portal/services/publicPortalService";
import { useAuth } from "@/features/security/components/AuthProvider";
import type { PaginationMeta } from "@/features/security/types";
import { BffError } from "@/lib/bff/client";
import {
  closeCashRegister,
  collectOrderPayment,
  fetchActiveCashRegister,
  fetchCashRegisterDetail,
  fetchCashRegistersHistory,
  fetchReceiptData,
  openCashRegister,
  recordCashExpense,
  voidCashMovement,
} from "../services/financeService";
import type {
  CashMovementItem,
  CashRegisterItem,
  PaymentMethodCode,
  PrintableReceiptData,
} from "../types";
import { PAYMENT_METHODS_LIST, PAYMENT_METHOD_LABELS } from "../utils/labels";
import { ReceiptModal } from "./ReceiptModal";

interface DraftPaymentLine {
  payment_method: PaymentMethodCode;
  amount: string;
  tendered_amount: string;
  reference: string;
}

export function CashRegisterManager() {
  const { can } = useAuth();
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");

  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [activeRegister, setActiveRegister] = useState<CashRegisterItem | null>(
    null,
  );
  const [pendingOrders, setPendingOrders] = useState<InternalOrderRecord[]>([]);
  const [historyRegisters, setHistoryRegisters] = useState<CashRegisterItem[]>(
    [],
  );
  const [historyMeta, setHistoryMeta] = useState<PaginationMeta | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyBranchFilter, setHistoryBranchFilter] = useState("");

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Formulario de apertura de caja
  const [openBranchId, setOpenBranchId] = useState("");
  const [openingAmount, setOpeningAmount] = useState("100.00");
  const [openingNotes, setOpeningNotes] = useState("");
  const [openingSubmit, setOpeningSubmit] = useState(false);

  // Modal de cobro (soporta pagos totales, parciales y divididos)
  const [collectTarget, setCollectTarget] =
    useState<InternalOrderRecord | null>(null);
  const [paymentLines, setPaymentLines] = useState<DraftPaymentLine[]>([]);
  const [collectError, setCollectError] = useState<string | null>(null);
  const [collecting, setCollecting] = useState(false);

  // Modal de egreso menor
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseMethod, setExpenseMethod] = useState<PaymentMethodCode>("cash");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseConcept, setExpenseConcept] = useState("");
  const [expenseReference, setExpenseReference] = useState("");
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [savingExpense, setSavingExpense] = useState(false);

  // Modal de anulación auditada
  const [voidTarget, setVoidTarget] = useState<CashMovementItem | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidError, setVoidError] = useState<string | null>(null);
  const [voiding, setVoiding] = useState(false);

  // Modal de cierre y arqueo
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [declaredCash, setDeclaredCash] = useState("");
  const [closingNotes, setClosingNotes] = useState("");
  const [closeError, setCloseError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  // Detalle de turno histórico y comprobante imprimible
  const [historyDetail, setHistoryDetail] = useState<CashRegisterItem | null>(
    null,
  );
  const [printableReceipt, setPrintableReceipt] =
    useState<PrintableReceiptData | null>(null);

  const canView = can("cash_registers.view");
  const canOpen = can("cash_registers.open");
  const canCollect = can("cash_registers.collect");
  const canExpense = can("cash_registers.expense");
  const canVoid = can("cash_registers.void");
  const canClose = can("cash_registers.close");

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

  const effectiveOpenBranchId =
    openBranchId || (branches[0] ? String(branches[0].id) : "");

  useEffect(() => {
    if (!canView) {
      return;
    }

    let cancelled = false;

    async function loadCashWorkspace(): Promise<void> {
      try {
        const [activeRes, historyRes] = await Promise.all([
          fetchActiveCashRegister(),
          fetchCashRegistersHistory({
            branch_id: historyBranchFilter
              ? Number(historyBranchFilter)
              : undefined,
            page: historyPage,
          }),
        ]);

        if (cancelled) {
          return;
        }

        const currentReg = activeRes.data;
        setActiveRegister(currentReg);
        setHistoryRegisters(historyRes.data);
        setHistoryMeta(historyRes.meta);
        setErrorMessage(null);

        if (currentReg && can("orders.view")) {
          const ordersRes = await fetchInternalOrders({
            branch_id: currentReg.branch_id,
            per_page: 50,
          });
          if (!cancelled) {
            setPendingOrders(
              ordersRes.data.filter(
                (o) =>
                  o.status !== "cancelled" &&
                  o.payment_status !== "paid" &&
                  o.pending_balance > 0,
              ),
            );
          }
        } else if (!cancelled) {
          setPendingOrders([]);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo cargar la información de caja.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCashWorkspace();

    return () => {
      cancelled = true;
    };
  }, [canView, can, historyBranchFilter, historyPage, reloadTick]);

  async function handleOpenRegister(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!effectiveOpenBranchId) {
      return;
    }

    setErrorMessage(null);
    setStatusMessage(null);
    setOpeningSubmit(true);

    try {
      await openCashRegister({
        branch_id: Number(effectiveOpenBranchId),
        opening_amount: Number(openingAmount) || 0,
        opening_notes: openingNotes.trim() || null,
      });
      setOpeningNotes("");
      setStatusMessage("Turno de caja abierto correctamente.");
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible abrir el turno de caja.",
      );
    } finally {
      setOpeningSubmit(false);
    }
  }

  function openCollectModal(order: InternalOrderRecord): void {
    setCollectTarget(order);
    setCollectError(null);
    setPaymentLines([
      {
        payment_method: "cash",
        amount: order.pending_balance.toFixed(2),
        tendered_amount: order.pending_balance.toFixed(2),
        reference: "",
      },
    ]);
  }

  async function handleSubmitCollection(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!activeRegister || !collectTarget) {
      return;
    }

    setCollectError(null);
    setCollecting(true);

    try {
      const res = await collectOrderPayment(activeRegister.id, {
        order_id: collectTarget.id,
        payments: paymentLines.map((line) => ({
          payment_method: line.payment_method,
          amount: Number(line.amount),
          tendered_amount:
            line.payment_method === "cash" && line.tendered_amount.trim() !== ""
              ? Number(line.tendered_amount)
              : null,
          reference: line.reference.trim() || null,
        })),
      });

      setCollectTarget(null);
      setStatusMessage(
        `Cobro registrado (${res.data.movements
          .map((m) => m.receipt_code)
          .join(", ")}).`,
      );

      const firstMovement = res.data.movements[0];
      if (firstMovement) {
        try {
          const receiptRes = await fetchReceiptData(firstMovement.id);
          setPrintableReceipt(receiptRes.data);
        } catch {
          // Si falla la vista previa del ticket, el cobro ya se registró.
        }
      }

      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setCollectError(
        error instanceof BffError
          ? error.message
          : "No fue posible registrar el cobro.",
      );
    } finally {
      setCollecting(false);
    }
  }

  async function handleSubmitExpense(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!activeRegister) {
      return;
    }

    setExpenseError(null);
    setSavingExpense(true);

    try {
      const res = await recordCashExpense(activeRegister.id, {
        payment_method: expenseMethod,
        amount: Number(expenseAmount),
        concept: expenseConcept.trim(),
        reference: expenseReference.trim() || null,
      });

      setExpenseModalOpen(false);
      setExpenseAmount("");
      setExpenseConcept("");
      setExpenseReference("");
      setStatusMessage(`Egreso ${res.data.receipt_code} registrado.`);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setExpenseError(
        error instanceof BffError
          ? error.message
          : "No fue posible registrar el egreso.",
      );
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleSubmitVoid(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!voidTarget) {
      return;
    }

    setVoidError(null);
    setVoiding(true);

    try {
      await voidCashMovement(voidTarget.id, voidReason.trim());
      setVoidTarget(null);
      setVoidReason("");
      setStatusMessage("Movimiento anulado y auditado correctamente.");
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setVoidError(
        error instanceof BffError
          ? error.message
          : "No fue posible anular el movimiento.",
      );
    } finally {
      setVoiding(false);
    }
  }

  async function handleSubmitClose(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!activeRegister) {
      return;
    }

    setCloseError(null);
    setClosing(true);

    try {
      const res = await closeCashRegister(activeRegister.id, {
        declared_cash_amount: Number(declaredCash),
        closing_notes: closingNotes.trim() || null,
      });

      setCloseModalOpen(false);
      setClosingNotes("");
      setHistoryDetail(res.data);
      setStatusMessage(`Caja ${res.data.code} cerrada y arqueada.`);
      setLoading(true);
      setReloadTick((prev) => prev + 1);
    } catch (error) {
      setCloseError(
        error instanceof BffError
          ? error.message
          : "No fue posible cerrar la caja.",
      );
    } finally {
      setClosing(false);
    }
  }

  async function handleOpenReceipt(movementId: number): Promise<void> {
    setErrorMessage(null);
    try {
      const res = await fetchReceiptData(movementId);
      setPrintableReceipt(res.data);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo cargar el comprobante.",
      );
    }
  }

  async function handleOpenHistoryDetail(registerId: number): Promise<void> {
    setErrorMessage(null);
    try {
      const res = await fetchCashRegisterDetail(registerId);
      setHistoryDetail(res.data);
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No se pudo cargar el detalle del turno.",
      );
    }
  }

  if (!canView) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        No tienes permisos para acceder al módulo de Flujo de Caja.
      </div>
    );
  }

  const collectSum =
    Math.round(
      paymentLines.reduce((acc, l) => acc + (Number(l.amount) || 0), 0) * 100,
    ) / 100;

  const expectedCash = activeRegister?.summary.expected_cash_amount ?? 0;
  const previewDiff =
    declaredCash.trim() !== ""
      ? Math.round((Number(declaredCash) - expectedCash) * 100) / 100
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Wallet className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Flujo de Caja</h1>
            <p className="text-sm text-muted-foreground">
              Apertura de turno, cobros divididos, comprobantes REC-*, egresos y
              arqueo de cierre.
            </p>
          </div>
        </div>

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
      </div>

      <div className="inline-flex rounded-lg border border-border bg-card p-1 text-sm">
        <button
          type="button"
          onClick={() => setActiveTab("active")}
          className={`rounded-md px-3.5 py-1.5 font-medium transition-colors ${
            activeTab === "active"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Turno actual {activeRegister ? `(${activeRegister.code})` : ""}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`rounded-md px-3.5 py-1.5 font-medium transition-colors ${
            activeTab === "history"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Historial de cajas
        </button>
      </div>

      {statusMessage && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {activeTab === "active" && (
        <>
          {loading ? (
            <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
              Cargando estado de caja...
            </div>
          ) : !activeRegister ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xs">
              <h2 className="text-lg font-bold">No tienes una caja abierta</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Abre tu turno de caja indicando la sede y el fondo inicial en
                efectivo para empezar a registrar cobros.
              </p>

              {canOpen ? (
                <form
                  onSubmit={(event) => void handleOpenRegister(event)}
                  className="mt-5 space-y-4"
                >
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Sede</label>
                    <select
                      required
                      value={effectiveOpenBranchId}
                      onChange={(event) => setOpenBranchId(event.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      {branches.map((branch) => (
                        <option key={branch.id} value={String(branch.id)}>
                          {branch.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      Fondo inicial en efectivo (S/)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={openingAmount}
                      onChange={(event) => setOpeningAmount(event.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-medium">
                      Observación de apertura (opcional)
                    </label>
                    <input
                      type="text"
                      value={openingNotes}
                      onChange={(event) => setOpeningNotes(event.target.value)}
                      placeholder="Ej. Turno almuerzo, billetes sencillos..."
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={openingSubmit || !effectiveOpenBranchId}
                  >
                    {openingSubmit ? "Abriendo caja..." : "Abrir turno de caja"}
                  </Button>
                </form>
              ) : (
                <p className="mt-4 text-xs text-muted-foreground">
                  Tu rol no tiene permiso para abrir turnos de caja.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Encabezado y acciones del turno */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <p className="font-mono text-sm font-bold">
                      {activeRegister.code}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      · {activeRegister.branch?.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Abierta el{" "}
                    {new Date(activeRegister.opened_at).toLocaleString("es-PE")}{" "}
                    por {activeRegister.opened_by?.name}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {canExpense && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setExpenseError(null);
                        setExpenseModalOpen(true);
                      }}
                    >
                      <ArrowDownCircle className="mr-1.5 h-4 w-4" />
                      Registrar egreso
                    </Button>
                  )}

                  {canClose && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        setCloseError(null);
                        setDeclaredCash(
                          activeRegister.summary.expected_cash_amount.toFixed(2),
                        );
                        setCloseModalOpen(true);
                      }}
                    >
                      <Lock className="mr-1.5 h-4 w-4" />
                      Cerrar y arquear caja
                    </Button>
                  )}
                </div>
              </div>

              {/* KPIs financieros del turno */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs uppercase text-muted-foreground">
                    Fondo inicial
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    S/ {activeRegister.summary.opening_amount.toFixed(2)}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs uppercase text-muted-foreground">
                    Ventas cobradas
                  </p>
                  <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    S/ {activeRegister.summary.total_sales.toFixed(2)}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs uppercase text-muted-foreground">
                    Egresos registrados
                  </p>
                  <p className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
                    S/ {activeRegister.summary.total_expenses.toFixed(2)}
                  </p>
                </div>

                <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
                  <p className="text-xs font-semibold uppercase text-primary">
                    Efectivo esperado en caja
                  </p>
                  <p className="mt-1 text-xl font-bold">
                    S/ {activeRegister.summary.expected_cash_amount.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Desglose por método de pago */}
              <div className="grid gap-2.5 sm:grid-cols-5">
                {PAYMENT_METHODS_LIST.map((m) => (
                  <div
                    key={m.code}
                    className="rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs"
                  >
                    <p className="text-muted-foreground">{m.label}</p>
                    <p className="mt-0.5 font-mono text-sm font-bold">
                      S/{" "}
                      {(
                        activeRegister.summary.sales_by_method[m.code] ?? 0
                      ).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Pedidos pendientes de cobro */}
              <div className="space-y-3 rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold">
                      Pedidos pendientes de cobro ({pendingOrders.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Pedidos activos en {activeRegister.branch?.name} con saldo
                      por cobrar.
                    </p>
                  </div>
                </div>

                {pendingOrders.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No hay pedidos con saldo pendiente en esta sede.
                  </p>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {pendingOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex flex-col justify-between rounded-lg border border-border p-3.5 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold">
                              {order.code}
                            </span>
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium">
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>
                          </div>
                          <p className="font-medium text-foreground">
                            {order.dining_table
                              ? `${order.dining_table.name} · `
                              : `${FULFILLMENT_LABELS[order.fulfillment_type]} · `}
                            {order.customer_name}
                          </p>
                          <div className="flex justify-between pt-1 text-muted-foreground">
                            <span>Total: S/ {order.total.toFixed(2)}</span>
                            <span className="font-semibold text-foreground">
                              Saldo: S/ {order.pending_balance.toFixed(2)}
                            </span>
                          </div>
                        </div>

                        {canCollect && (
                          <Button
                            type="button"
                            size="sm"
                            className="mt-3 w-full"
                            onClick={() => openCollectModal(order)}
                          >
                            <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                            Cobrar S/ {order.pending_balance.toFixed(2)}
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tabla de movimientos del turno */}
              <div className="overflow-x-auto rounded-xl border border-border bg-card">
                <div className="border-b border-border px-4 py-3">
                  <h2 className="text-sm font-semibold">
                    Movimientos del turno (
                    {activeRegister.movements?.length ?? 0})
                  </h2>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Comprobante</th>
                      <th className="px-4 py-2.5 font-medium">Concepto</th>
                      <th className="px-4 py-2.5 font-medium">Medio</th>
                      <th className="px-4 py-2.5 font-medium">Monto</th>
                      <th className="px-4 py-2.5 font-medium">Estado</th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(activeRegister.movements ?? []).length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-4 py-6 text-center text-xs text-muted-foreground"
                        >
                          Aún no se registran cobros ni egresos en este turno.
                        </td>
                      </tr>
                    ) : (
                      (activeRegister.movements ?? []).map((mov) => (
                        <tr
                          key={mov.id}
                          className={
                            mov.status === "voided"
                              ? "bg-muted/30 opacity-60"
                              : "hover:bg-muted/30"
                          }
                        >
                          <td className="px-4 py-2.5">
                            <p className="font-mono text-xs font-bold">
                              {mov.receipt_code}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {mov.created_at
                                ? new Date(mov.created_at).toLocaleTimeString(
                                    "es-PE",
                                  )
                                : ""}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 text-xs">
                            <p className="font-medium">{mov.concept}</p>
                            {mov.void_reason && (
                              <p className="text-[11px] text-destructive">
                                Motivo anulación: {mov.void_reason}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-xs">
                            {PAYMENT_METHOD_LABELS[mov.payment_method]}
                          </td>
                          <td
                            className={`px-4 py-2.5 font-mono text-xs font-bold ${
                              mov.type === "expense"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-emerald-600 dark:text-emerald-400"
                            }`}
                          >
                            {mov.type === "expense" ? "-" : "+"} S/{" "}
                            {mov.amount.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                mov.status === "active"
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                  : "bg-destructive/15 text-destructive"
                              }`}
                            >
                              {mov.status === "active" ? "Vigente" : "Anulado"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <div className="inline-flex gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void handleOpenReceipt(mov.id)}
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </Button>
                              {canVoid && mov.status === "active" && (
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setVoidTarget(mov);
                                    setVoidReason("");
                                    setVoidError(null);
                                  }}
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <select
              value={historyBranchFilter}
              onChange={(event) => {
                setHistoryPage(1);
                setLoading(true);
                setHistoryBranchFilter(event.target.value);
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
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Turno</th>
                  <th className="px-4 py-3 font-medium">Sede / Cajero</th>
                  <th className="px-4 py-3 font-medium">Ventas</th>
                  <th className="px-4 py-3 font-medium">Egresos</th>
                  <th className="px-4 py-3 font-medium">Arqueo (Dif.)</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 text-right font-medium">Ver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {historyRegisters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      No hay sesiones de caja registradas.
                    </td>
                  </tr>
                ) : (
                  historyRegisters.map((reg) => (
                    <tr key={reg.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-bold">{reg.code}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(reg.opened_at).toLocaleString("es-PE")}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium">{reg.branch?.name}</p>
                        <p className="text-muted-foreground">
                          {reg.opened_by?.name}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        S/ {reg.summary.total_sales.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        S/ {reg.summary.total_expenses.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {reg.cash_difference !== null ? (
                          <span
                            className={
                              reg.cash_difference === 0
                                ? "text-emerald-600"
                                : reg.cash_difference > 0
                                  ? "text-blue-600"
                                  : "text-destructive"
                            }
                          >
                            {reg.cash_difference >= 0 ? "+" : ""}S/{" "}
                            {reg.cash_difference.toFixed(2)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            reg.status === "open"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {reg.status === "open" ? "Abierta" : "Cerrada"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleOpenHistoryDetail(reg.id)}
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

          {historyMeta && historyMeta.last_page > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Página {historyMeta.current_page} de {historyMeta.last_page}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={historyMeta.current_page <= 1}
                  onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={historyMeta.current_page >= historyMeta.last_page}
                  onClick={() => setHistoryPage((p) => p + 1)}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de Cobro / Pago Dividido */}
      {collectTarget && activeRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold">
                  Cobrar {collectTarget.code}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {collectTarget.customer_name} · Saldo pendiente:{" "}
                  <span className="font-bold text-foreground">
                    S/ {collectTarget.pending_balance.toFixed(2)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(event) => void handleSubmitCollection(event)}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                {collectError && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {collectError}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Líneas de pago (puedes dividir entre varios medios)
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const remaining = Math.max(
                        0,
                        Math.round(
                          (collectTarget.pending_balance - collectSum) * 100,
                        ) / 100,
                      );
                      setPaymentLines((prev) => [
                        ...prev,
                        {
                          payment_method: "yape_plin",
                          amount: remaining > 0 ? remaining.toFixed(2) : "0.00",
                          tendered_amount: "",
                          reference: "",
                        },
                      ]);
                    }}
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Dividir pago
                  </Button>
                </div>

                <div className="space-y-3">
                  {paymentLines.map((line, idx) => {
                    const change =
                      line.payment_method === "cash"
                        ? Math.max(
                            0,
                            Math.round(
                              ((Number(line.tendered_amount) || 0) -
                                (Number(line.amount) || 0)) *
                                100,
                            ) / 100,
                          )
                        : 0;

                    return (
                      <div
                        key={idx}
                        className="space-y-2 rounded-lg border border-border p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <select
                            value={line.payment_method}
                            onChange={(event) =>
                              setPaymentLines((prev) =>
                                prev.map((l, i) =>
                                  i === idx
                                    ? {
                                        ...l,
                                        payment_method: event.target
                                          .value as PaymentMethodCode,
                                      }
                                    : l,
                                ),
                              )
                            }
                            className="rounded-md border border-input bg-background px-2.5 py-1.5 text-xs font-medium"
                          >
                            {PAYMENT_METHODS_LIST.map((m) => (
                              <option key={m.code} value={m.code}>
                                {m.label}
                              </option>
                            ))}
                          </select>

                          {paymentLines.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPaymentLines((prev) =>
                                  prev.filter((_, i) => i !== idx),
                                )
                              }
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="space-y-1">
                            <label className="text-[11px] text-muted-foreground">
                              Importe a cobrar (S/)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={line.amount}
                              onChange={(event) =>
                                setPaymentLines((prev) =>
                                  prev.map((l, i) =>
                                    i === idx
                                      ? { ...l, amount: event.target.value }
                                      : l,
                                  ),
                                )
                              }
                              className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                            />
                          </div>

                          {line.payment_method === "cash" ? (
                            <div className="space-y-1">
                              <label className="text-[11px] text-muted-foreground">
                                Recibido efectivo (vuelto: S/{" "}
                                {change.toFixed(2)})
                              </label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={line.tendered_amount}
                                onChange={(event) =>
                                  setPaymentLines((prev) =>
                                    prev.map((l, i) =>
                                      i === idx
                                        ? {
                                            ...l,
                                            tendered_amount: event.target.value,
                                          }
                                        : l,
                                    ),
                                  )
                                }
                                className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                              />
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <label className="text-[11px] text-muted-foreground">
                                N° operación / referencia
                              </label>
                              <input
                                type="text"
                                value={line.reference}
                                onChange={(event) =>
                                  setPaymentLines((prev) =>
                                    prev.map((l, i) =>
                                      i === idx
                                        ? {
                                            ...l,
                                            reference: event.target.value,
                                          }
                                        : l,
                                    ),
                                  )
                                }
                                placeholder="Opcional"
                                className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between rounded-lg bg-muted/60 px-4 py-3 text-sm font-bold">
                  <span>Total a cobrar ahora</span>
                  <span>
                    S/ {collectSum.toFixed(2)} / S/{" "}
                    {collectTarget.pending_balance.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCollectTarget(null)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={collecting}>
                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                  {collecting ? "Registrando cobro..." : "Confirmar cobro"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Egreso Menor */}
      {expenseModalOpen && activeRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Registrar egreso menor</h2>
              <button
                type="button"
                onClick={() => setExpenseModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {expenseError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {expenseError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSubmitExpense(event)}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium">Medio</label>
                  <select
                    value={expenseMethod}
                    onChange={(event) =>
                      setExpenseMethod(event.target.value as PaymentMethodCode)
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    {PAYMENT_METHODS_LIST.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">Monto (S/)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={expenseAmount}
                    onChange={(event) => setExpenseAmount(event.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">Concepto *</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={expenseConcept}
                  onChange={(event) => setExpenseConcept(event.target.value)}
                  placeholder="Ej. Compra de hielo, delivery motorizado..."
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">
                  N° documento / referencia (opcional)
                </label>
                <input
                  type="text"
                  value={expenseReference}
                  onChange={(event) => setExpenseReference(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setExpenseModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={savingExpense}>
                  {savingExpense ? "Guardando..." : "Registrar egreso"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Anulación */}
      {voidTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Anular {voidTarget.receipt_code}
              </h2>
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 text-xs text-muted-foreground">
              Esta acción queda registrada en auditoría y revertirá el saldo
              pagado del pedido asociado.
            </p>

            {voidError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {voidError}
              </div>
            )}

            <form
              onSubmit={(event) => void handleSubmitVoid(event)}
              className="space-y-4"
            >
              <textarea
                rows={3}
                required
                minLength={5}
                value={voidReason}
                onChange={(event) => setVoidReason(event.target.value)}
                placeholder="Motivo de la anulación *"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setVoidTarget(null)}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="destructive" disabled={voiding}>
                  {voiding ? "Anulando..." : "Confirmar anulación"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Cierre y Arqueo */}
      {closeModalOpen && activeRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Cierre y Arqueo — {activeRegister.code}
              </h2>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {closeError && (
              <div className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {closeError}
              </div>
            )}

            <div className="mb-4 space-y-1.5 rounded-lg bg-muted/60 p-3.5 text-xs">
              <div className="flex justify-between">
                <span>Fondo inicial:</span>
                <span className="font-mono">
                  S/ {activeRegister.summary.opening_amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Ventas en efectivo:</span>
                <span className="font-mono">
                  S/ {(activeRegister.summary.sales_by_method.cash ?? 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Egresos en efectivo:</span>
                <span className="font-mono">
                  - S/ {activeRegister.summary.cash_expenses.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-bold">
                <span>Efectivo esperado:</span>
                <span className="font-mono">S/ {expectedCash.toFixed(2)}</span>
              </div>
            </div>

            <form
              onSubmit={(event) => void handleSubmitClose(event)}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-sm font-medium">
                  Efectivo contado físicamente (S/)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={declaredCash}
                  onChange={(event) => setDeclaredCash(event.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <p
                  className={`text-xs font-semibold ${
                    previewDiff === 0
                      ? "text-emerald-600"
                      : previewDiff > 0
                        ? "text-blue-600"
                        : "text-destructive"
                  }`}
                >
                  Diferencia estimada: {previewDiff >= 0 ? "+" : ""}S/{" "}
                  {previewDiff.toFixed(2)}{" "}
                  {previewDiff === 0
                    ? "(Cuadre exacto)"
                    : previewDiff > 0
                      ? "(Sobrante)"
                      : "(Faltante)"}
                </p>
              </div>

              <textarea
                rows={2}
                value={closingNotes}
                onChange={(event) => setClosingNotes(event.target.value)}
                placeholder="Notas de cierre (opcional)"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCloseModalOpen(false)}
                >
                  Cancelar
                </Button>
                <Button type="submit" variant="destructive" disabled={closing}>
                  {closing ? "Cerrando..." : "Confirmar cierre definitivo"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Detalle Histórico de Turno */}
      {historyDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-border bg-card shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="font-mono text-lg font-bold">
                  Arqueo {historyDetail.code}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {historyDetail.branch?.name} · Abrió:{" "}
                  {historyDetail.opened_by?.name}
                  {historyDetail.closed_by
                    ? ` · Cerró: ${historyDetail.closed_by.name}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryDetail(null)}
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
              <div className="grid gap-3 rounded-lg bg-muted/50 p-4 sm:grid-cols-2">
                <p>
                  <span className="font-semibold">Fondo inicial:</span> S/{" "}
                  {historyDetail.summary.opening_amount.toFixed(2)}
                </p>
                <p>
                  <span className="font-semibold">Ventas totales:</span> S/{" "}
                  {historyDetail.summary.total_sales.toFixed(2)}
                </p>
                <p>
                  <span className="font-semibold">Egresos totales:</span> S/{" "}
                  {historyDetail.summary.total_expenses.toFixed(2)}
                </p>
                <p>
                  <span className="font-semibold">Efectivo esperado:</span> S/{" "}
                  {historyDetail.expected_cash_amount.toFixed(2)}
                </p>
                <p>
                  <span className="font-semibold">Efectivo declarado:</span>{" "}
                  {historyDetail.declared_cash_amount !== null
                    ? `S/ ${historyDetail.declared_cash_amount.toFixed(2)}`
                    : "Turno abierto"}
                </p>
                <p>
                  <span className="font-semibold">Diferencia:</span>{" "}
                  {historyDetail.cash_difference !== null
                    ? `${historyDetail.cash_difference >= 0 ? "+" : ""}S/ ${historyDetail.cash_difference.toFixed(2)}`
                    : "—"}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold uppercase text-muted-foreground">
                  Ventas por medio de pago
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {PAYMENT_METHODS_LIST.map((m) => (
                    <div
                      key={m.code}
                      className="rounded border border-border px-3 py-2"
                    >
                      <p className="text-muted-foreground">{m.label}</p>
                      <p className="font-mono font-bold">
                        S/{" "}
                        {(
                          historyDetail.summary.sales_by_method[m.code] ?? 0
                        ).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {historyDetail.movements && historyDetail.movements.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold uppercase text-muted-foreground">
                    Movimientos ({historyDetail.movements.length})
                  </p>
                  <div className="divide-y divide-border rounded-lg border border-border">
                    {historyDetail.movements.map((mov) => (
                      <div
                        key={mov.id}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <div>
                          <p className="font-mono font-bold">
                            {mov.receipt_code}{" "}
                            {mov.status === "voided" ? "(ANULADO)" : ""}
                          </p>
                          <p className="text-muted-foreground">{mov.concept}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold">
                            {mov.type === "expense" ? "-" : "+"}S/{" "}
                            {mov.amount.toFixed(2)}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleOpenReceipt(mov.id)}
                          >
                            <Printer className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ReceiptModal
        receipt={printableReceipt}
        onClose={() => setPrintableReceipt(null)}
      />
    </div>
  );
}
