"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ExternalLink, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import { fetchPublicOrderByCode } from "../services/publicPortalService";
import type { PublicOrderRecord } from "../types";

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_whatsapp: "Pendiente de confirmación por WhatsApp",
  pending_payment: "Pendiente de pago",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo para entrega",
  delivered: "Entregado",
  cancelled: "Anulado",
};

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

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Seguimiento de Pedido
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ingresa tu código de pedido (ej. ORD-20261215-XXXXXX) para ver el
          estado actual.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex gap-2 rounded-xl border border-border bg-card p-3"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            required
            value={codeInput}
            onChange={(event) => setCodeInput(event.target.value)}
            placeholder="ORD-YYYYMMDD-XXXXXX"
            className="w-full rounded-md border border-input bg-background py-2 pr-3 pl-9 font-mono text-sm uppercase"
          />
        </div>
        <Button type="submit" disabled={loading}>
          {loading ? "Buscando..." : "Consultar"}
        </Button>
      </form>

      {errorMessage && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {order && (
        <div className="space-y-5 rounded-2xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-4">
            <div>
              <p className="font-mono text-lg font-bold">{order.code}</p>
              <p className="text-xs text-muted-foreground">
                {order.branch?.name} ·{" "}
                {order.fulfillment_type === "delivery"
                  ? "Delivery"
                  : "Recojo en tienda"}
              </p>
            </div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {ORDER_STATUS_LABELS[order.status] ?? order.status}
            </span>
          </div>

          <div className="space-y-2">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 text-sm"
              >
                <div>
                  <p className="font-medium">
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
                <span className="font-medium">
                  {order.currency_code} {item.line_total.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-4 text-base font-bold">
            <span>Total</span>
            <span>
              {order.currency_code} {order.total.toFixed(2)}
            </span>
          </div>

          {order.checkout_method === "whatsapp" && order.whatsapp_url && (
            <a
              href={order.whatsapp_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Reabrir pedido en WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
