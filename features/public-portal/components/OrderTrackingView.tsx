"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  ExternalLink,
  MessageCircle,
  Search,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { fetchPublicOrderByCode } from "../services/publicPortalService";
import type { PublicOrderRecord } from "../types";
import { FOCUS_RING_CLASS, formatCurrency } from "../utils/formatters";

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_whatsapp: "Pendiente de confirmación por WhatsApp",
  pending_payment: "Pendiente de pago",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo para entrega",
  delivered: "Entregado",
  cancelled: "Anulado",
};

const PROGRESS_STEPS: Array<{ key: string; label: string }> = [
  { key: "confirmed", label: "Confirmado" },
  { key: "preparing", label: "En cocina" },
  { key: "ready", label: "Listo" },
  { key: "delivered", label: "Entregado" },
];

function resolveStepIndex(status: string): number {
  switch (status) {
    case "confirmed":
      return 0;
    case "preparing":
      return 1;
    case "ready":
      return 2;
    case "delivered":
      return 3;
    default:
      return -1;
  }
}

export function OrderTrackingView() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("codigo") ?? "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [activeCode, setActiveCode] = useState(initialCode);
  const [order, setOrder] = useState<PublicOrderRecord | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(initialCode));

  useEffect(() => {
    if (!activeCode.trim()) {
      return;
    }

    let cancelled = false;

    async function loadOrder(): Promise<void> {
      try {
        const response = await fetchPublicOrderByCode(activeCode);
        if (cancelled) {
          return;
        }
        setOrder(response.data);
        setErrorMessage(null);
      } catch (error) {
        if (!cancelled) {
          setOrder(null);
          setErrorMessage(
            error instanceof BffError
              ? error.message
              : "No se pudo consultar el pedido.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadOrder();

    return () => {
      cancelled = true;
    };
  }, [activeCode]);

  function handleSearch(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const cleaned = codeInput.trim().toUpperCase();
    if (!cleaned) {
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    setActiveCode(cleaned);
  }

  const currentStepIdx = order ? resolveStepIndex(order.status) : -1;
  const isCancelled = order?.status === "cancelled";
  const isPendingConfirmation =
    order?.status === "pending_whatsapp" || order?.status === "pending_payment";
  const progressPercent =
    currentStepIdx <= 0
      ? 0
      : Math.round((currentStepIdx / (PROGRESS_STEPS.length - 1)) * 100);

  return (
    <div>
      <section className="public-hero-surface border-b border-border">
        <div className="mx-auto max-w-2xl space-y-2 px-4 py-12 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Estado en tiempo real
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Seguimiento de Pedido
          </h1>
          <p className="mx-auto max-w-prose text-sm text-muted-foreground">
            Ingresa tu código de pedido (ej.{" "}
            <span className="font-mono font-semibold text-foreground">
              ORD-20261216-XXXXXX
            </span>
            ) para consultar su avance.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1">
            <label
              htmlFor="tracking-code-input"
              className="text-xs font-semibold text-muted-foreground"
            >
              Código de pedido
            </label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                id="tracking-code-input"
                type="text"
                required
                value={codeInput}
                onChange={(event) => setCodeInput(event.target.value)}
                placeholder="ORD-YYYYMMDD-XXXXXX"
                className={`min-h-11 w-full rounded-xl border border-input bg-background py-2 pr-3 pl-10 font-mono text-sm uppercase ${FOCUS_RING_CLASS}`}
              />
            </div>
          </div>
          <Button
            type="submit"
            className="min-h-11 rounded-xl px-6 font-semibold"
            disabled={loading}
          >
            {loading ? "Buscando..." : "Consultar"}
          </Button>
        </form>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          >
            {errorMessage}
          </div>
        )}

        {loading && (
          <div
            aria-busy="true"
            className="space-y-4 rounded-2xl border border-border bg-card p-6"
          >
            <div className="h-6 w-48 animate-pulse rounded bg-muted" />
            <div className="h-14 w-full animate-pulse rounded-xl bg-muted" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-muted" />
          </div>
        )}

        {!loading && order && (
          <div
            role="region"
            aria-label={`Detalle del pedido ${order.code}`}
            className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/50 px-6 py-5">
              <div>
                <p className="font-mono text-lg font-bold text-foreground">
                  {order.code}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {order.branch?.name} ·{" "}
                  {order.fulfillment_type === "delivery"
                    ? "Delivery"
                    : "Recojo en tienda"}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isCancelled
                    ? "bg-destructive/15 text-destructive"
                    : isPendingConfirmation
                      ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      : "bg-primary/12 text-primary"
                }`}
              >
                {ORDER_STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>

            <div className="space-y-6 p-6">
              {/* Stepper visual con barra conectora continua (Gestalt) */}
              {isCancelled ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs font-medium text-destructive">
                  <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    Este pedido fue anulado. Si tienes consultas, comunícate por
                    WhatsApp con la sede.
                  </span>
                </div>
              ) : (
                <div className="space-y-4">
                  {isPendingConfirmation && (
                    <p className="rounded-xl border border-amber-600/25 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-900 dark:text-amber-300">
                      Tu pedido está registrado y a la espera de confirmación en
                      sede para ingresar a cocina.
                    </p>
                  )}

                  <div className="relative pt-1">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-5 right-[12.5%] left-[12.5%] h-1 rounded-full bg-border"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>

                    <ol
                      aria-label="Progreso del pedido"
                      className="relative grid grid-cols-4 gap-2"
                    >
                      {PROGRESS_STEPS.map((step, idx) => {
                        const completed = currentStepIdx >= idx;
                        const isCurrent = currentStepIdx === idx;

                        return (
                          <li
                            key={step.key}
                            aria-current={isCurrent ? "step" : undefined}
                            className="flex flex-col items-center text-center"
                          >
                            <div
                              className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                                completed
                                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                                  : "border-border bg-card text-muted-foreground"
                              } ${isCurrent ? "ring-4 ring-primary/20" : ""}`}
                            >
                              {completed ? (
                                <Check className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                idx + 1
                              )}
                            </div>
                            <span
                              className={`mt-2 text-xs ${
                                completed
                                  ? "font-semibold text-foreground"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {step.label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </div>
              )}

              <div className="space-y-2.5 border-t border-border pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Detalle del consumo
                </h2>
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {item.quantity}x {item.item_name}
                      </p>
                      {item.selected_modifiers.length > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {item.selected_modifiers
                            .map((m) => m.option_name)
                            .join(", ")}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono font-semibold tabular-nums">
                      {formatCurrency(item.line_total, order.currency_code)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-border pt-4 text-base font-bold">
                <span>Total</span>
                <span className="font-mono text-lg tabular-nums text-primary">
                  {formatCurrency(order.total, order.currency_code)}
                </span>
              </div>

              {order.checkout_method === "whatsapp" && order.whatsapp_url && (
                <a
                  href={order.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 ${FOCUS_RING_CLASS}`}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Reabrir pedido en WhatsApp</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
