"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BffError } from "@/lib/bff/client";
import {
  calculateCartLineTotal,
  useCart,
} from "../context/CartProvider";
import { usePublicSite } from "../context/PublicSiteProvider";
import { submitPublicOrder } from "../services/publicPortalService";
import type { PublicOrderRecord } from "../types";
import { FOCUS_RING_CLASS, formatCurrency } from "../utils/formatters";
import { AccessibleDialog } from "./AccessibleDialog";

export function CartDrawer() {
  const { config } = usePublicSite();
  const {
    cart,
    totalItems,
    totalAmount,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [selectedFulfillment, setSelectedFulfillment] = useState<
    "pickup" | "delivery"
  >("pickup");
  const [selectedCheckout, setSelectedCheckout] = useState<
    "whatsapp" | "gateway"
  >("whatsapp");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] =
    useState<PublicOrderRecord | null>(null);
  const [completedCurrency, setCompletedCurrency] = useState<string>("S/");

  function handleClose(): void {
    setDrawerOpen(false);
    setCompletedOrder(null);
    setErrorMessage(null);
  }

  const branch = cart.branch;
  const currencySymbol =
    cart.currencySymbol || String(config?.settings.currency_symbol ?? "S/");
  const globalWhatsapp = Boolean(
    config?.settings.checkout_whatsapp_enabled ?? true,
  );
  const globalGateway = Boolean(
    config?.settings.checkout_gateway_enabled ?? true,
  );

  const whatsappEnabled = Boolean(
    branch?.whatsapp_checkout_enabled && globalWhatsapp,
  );
  const gatewayEnabled = Boolean(
    branch?.gateway_checkout_enabled && globalGateway,
  );

  const effectiveCheckout: "whatsapp" | "gateway" | null =
    selectedCheckout === "whatsapp" && whatsappEnabled
      ? "whatsapp"
      : selectedCheckout === "gateway" && gatewayEnabled
        ? "gateway"
        : whatsappEnabled
          ? "whatsapp"
          : gatewayEnabled
            ? "gateway"
            : null;

  const pickupAllowed = branch?.pickup_enabled ?? true;
  const deliveryAllowed = branch?.delivery_enabled ?? true;
  const effectiveFulfillment: "pickup" | "delivery" =
    selectedFulfillment === "delivery" && deliveryAllowed
      ? "delivery"
      : pickupAllowed
        ? "pickup"
        : "delivery";

  async function handleCheckoutSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (!branch || cart.items.length === 0 || !effectiveCheckout) {
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);
    const activeSymbol = currencySymbol;

    try {
      const response = await submitPublicOrder({
        branch_id: branch.id,
        fulfillment_type: effectiveFulfillment,
        checkout_method: effectiveCheckout,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim() || null,
        delivery_address:
          effectiveFulfillment === "delivery" ? deliveryAddress.trim() : null,
        notes: notes.trim() || null,
        items: cart.items.map((line) => ({
          menu_item_id: line.menuItemId,
          quantity: line.quantity,
          modifier_option_ids: line.modifiers.map((m) => m.option_id),
          notes: line.notes || null,
        })),
      });

      const order = response.data;
      setCompletedCurrency(activeSymbol);
      setCompletedOrder(order);
      clearCart();
      setNotes("");

      if (order.checkout_method === "whatsapp" && order.whatsapp_url) {
        window.open(order.whatsapp_url, "_blank", "noopener,noreferrer");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof BffError
          ? error.message
          : "No fue posible registrar tu pedido. Intenta nuevamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AccessibleDialog
      open={drawerOpen}
      onClose={handleClose}
      labelledBy="cart-drawer-title"
      variant="drawer"
    >
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id="cart-drawer-title" className="text-base font-bold">
              Tu Pedido
            </h2>
            {branch && (
              <p className="truncate text-xs text-muted-foreground">
                {branch.name}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar panel de carrito"
          className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground ${FOCUS_RING_CLASS}`}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {completedOrder ? (
          <div
            role="status"
            aria-live="polite"
            className="space-y-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5"
          >
            <div className="flex items-start gap-3 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-base font-bold">Pedido registrado</h3>
                <p className="font-mono text-xs font-semibold">
                  {completedOrder.code}
                </p>
              </div>
            </div>

            <dl className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Sede</dt>
                <dd className="font-semibold text-foreground">
                  {completedOrder.branch?.name}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Total</dt>
                <dd className="font-mono font-bold tabular-nums text-foreground">
                  {formatCurrency(
                    completedOrder.total,
                    completedCurrency || completedOrder.currency_code,
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Método</dt>
                <dd className="font-medium text-foreground">
                  {completedOrder.checkout_method === "whatsapp"
                    ? "WhatsApp"
                    : "Pasarela en línea"}
                </dd>
              </div>
            </dl>

            {completedOrder.checkout_method === "whatsapp" &&
              completedOrder.whatsapp_url && (
                <a
                  href={completedOrder.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 ${FOCUS_RING_CLASS}`}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Enviar pedido por WhatsApp</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}

            {completedOrder.checkout_method === "gateway" &&
              completedOrder.gateway && (
                <div className="space-y-1.5 rounded-xl border border-border bg-card p-4 text-xs">
                  <p className="font-semibold text-foreground">
                    Intento de pago generado
                  </p>
                  <p>
                    Referencia:{" "}
                    <span className="font-mono font-semibold">
                      {completedOrder.gateway.payment_reference}
                    </span>
                  </p>
                  <p>
                    Estado:{" "}
                    <span className="font-semibold uppercase">
                      {completedOrder.gateway.status}
                    </span>
                  </p>
                  <p className="pt-1 leading-relaxed text-muted-foreground">
                    Conserva tu código de pedido para consultar el avance en
                    seguimiento mientras se confirma el pago.
                  </p>
                </div>
              )}

            <div className="flex flex-col gap-2 pt-1">
              <Link
                href={`/seguimiento?codigo=${encodeURIComponent(completedOrder.code)}`}
                onClick={handleClose}
                className={`inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold hover:bg-accent ${FOCUS_RING_CLASS}`}
              >
                Ver seguimiento del pedido
              </Link>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={handleClose}
              >
                Seguir explorando
              </Button>
            </div>
          </div>
        ) : cart.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <ShoppingBag className="h-8 w-8" aria-hidden="true" />
            </div>
            <p className="text-base font-semibold">Tu carrito está vacío</p>
            <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">
              Elige una sucursal en nuestra carta para agregar tus platos
              favoritos.
            </p>
            <Link
              href="/carta"
              onClick={handleClose}
              className={`mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 ${FOCUS_RING_CLASS}`}
            >
              Ir a la carta
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <ul aria-label="Productos en tu carrito" className="space-y-3">
              {cart.items.map((line) => (
                <li
                  key={line.lineKey}
                  className="rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">
                        {line.name}
                      </p>
                      {line.modifiers.length > 0 && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {line.modifiers
                            .map((m) => m.option_name)
                            .join(", ")}
                        </p>
                      )}
                      {line.notes && (
                        <p className="mt-1 text-xs italic text-muted-foreground">
                          Nota: {line.notes}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(line.lineKey)}
                      aria-label={`Eliminar ${line.name} del carrito`}
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive ${FOCUS_RING_CLASS}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-lg border border-border bg-card">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(line.lineKey, line.quantity - 1)
                        }
                        aria-label={`Disminuir cantidad de ${line.name}`}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-l-lg hover:bg-accent ${FOCUS_RING_CLASS}`}
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span
                        aria-live="polite"
                        className="min-w-8 text-center text-sm font-semibold tabular-nums"
                      >
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(line.lineKey, line.quantity + 1)
                        }
                        aria-label={`Aumentar cantidad de ${line.name}`}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-r-lg hover:bg-accent ${FOCUS_RING_CLASS}`}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-bold tabular-nums">
                      {formatCurrency(
                        calculateCartLineTotal(line),
                        currencySymbol,
                      )}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="rounded-xl border border-border bg-muted/50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Productos ({totalItems})
                </span>
                <span className="font-mono text-lg font-bold tabular-nums">
                  {formatCurrency(totalAmount, currencySymbol)}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Los precios incluyen impuestos vigentes según la sede elegida.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
              >
                {errorMessage}
              </div>
            )}

            <form
              onSubmit={(event) => void handleCheckoutSubmit(event)}
              className="space-y-4"
            >
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Modalidad de entrega
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {pickupAllowed && (
                    <button
                      type="button"
                      aria-pressed={effectiveFulfillment === "pickup"}
                      onClick={() => setSelectedFulfillment("pickup")}
                      className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${FOCUS_RING_CLASS} ${
                        effectiveFulfillment === "pickup"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background hover:bg-accent"
                      }`}
                    >
                      Recojo en tienda
                    </button>
                  )}
                  {deliveryAllowed && (
                    <button
                      type="button"
                      aria-pressed={effectiveFulfillment === "delivery"}
                      onClick={() => setSelectedFulfillment("delivery")}
                      className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${FOCUS_RING_CLASS} ${
                        effectiveFulfillment === "delivery"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background hover:bg-accent"
                      }`}
                    >
                      Delivery
                    </button>
                  )}
                </div>
              </fieldset>

              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Canal para finalizar pedido
                </legend>
                {!whatsappEnabled && !gatewayEnabled ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
                  >
                    Esta sede no tiene canales de pedido online habilitados en
                    este momento.
                  </div>
                ) : (
                  <div className="grid gap-2">
                    {whatsappEnabled && (
                      <button
                        type="button"
                        aria-pressed={effectiveCheckout === "whatsapp"}
                        onClick={() => setSelectedCheckout("whatsapp")}
                        className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left text-xs transition-colors ${FOCUS_RING_CLASS} ${
                          effectiveCheckout === "whatsapp"
                            ? "border-emerald-600 bg-emerald-500/10"
                            : "border-border hover:bg-accent"
                        }`}
                      >
                        <MessageCircle
                          className="h-5 w-5 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-semibold text-foreground">
                            Enviar pedido por WhatsApp
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Confirmas directo con la sede y coordinas el pago.
                          </p>
                        </div>
                      </button>
                    )}

                    {gatewayEnabled && (
                      <button
                        type="button"
                        aria-pressed={effectiveCheckout === "gateway"}
                        onClick={() => setSelectedCheckout("gateway")}
                        className={`flex min-h-14 items-center gap-3 rounded-xl border p-3 text-left text-xs transition-colors ${FOCUS_RING_CLASS} ${
                          effectiveCheckout === "gateway"
                            ? "border-primary bg-primary/10"
                            : "border-border hover:bg-accent"
                        }`}
                      >
                        <CreditCard
                          className="h-5 w-5 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-semibold text-foreground">
                            Pagar con pasarela en línea
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Genera tu orden e intención de pago digital.
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                )}
              </fieldset>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="cart-customer-name"
                    className="text-xs font-medium text-foreground"
                  >
                    Nombre completo *
                  </label>
                  <input
                    id="cart-customer-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Ej. Ana Mendoza"
                    className={`min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="cart-customer-phone"
                    className="text-xs font-medium text-foreground"
                  >
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    id="cart-customer-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="Ej. 987 654 321"
                    className={`min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="cart-customer-email"
                    className="text-xs font-medium text-foreground"
                  >
                    Correo electrónico (opcional)
                  </label>
                  <input
                    id="cart-customer-email"
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    placeholder="nombre@correo.com"
                    className={`min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>

                {effectiveFulfillment === "delivery" && (
                  <div className="space-y-1">
                    <label
                      htmlFor="cart-delivery-address"
                      className="text-xs font-medium text-foreground"
                    >
                      Dirección de entrega y referencia *
                    </label>
                    <input
                      id="cart-delivery-address"
                      type="text"
                      required
                      autoComplete="street-address"
                      value={deliveryAddress}
                      onChange={(event) =>
                        setDeliveryAddress(event.target.value)
                      }
                      placeholder="Calle, número, piso y referencia"
                      className={`min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="cart-order-notes"
                    className="text-xs font-medium text-foreground"
                  >
                    Indicaciones adicionales (opcional)
                  </label>
                  <textarea
                    id="cart-order-notes"
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Ej. Timbre malogrado, cubiertos descartables..."
                    className={`w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ${FOCUS_RING_CLASS}`}
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="min-h-12 w-full text-sm font-semibold"
                disabled={submitting || !effectiveCheckout}
              >
                {submitting
                  ? "Procesando pedido..."
                  : effectiveCheckout === "whatsapp"
                    ? `Confirmar por WhatsApp · ${formatCurrency(totalAmount, currencySymbol)}`
                    : `Generar orden de pago · ${formatCurrency(totalAmount, currencySymbol)}`}
              </Button>
            </form>
          </div>
        )}
      </div>
    </AccessibleDialog>
  );
}
