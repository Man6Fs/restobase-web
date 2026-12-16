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

  if (!drawerOpen) {
    return null;
  }

  const branch = cart.branch;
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="flex h-full w-full max-w-md flex-col bg-card text-card-foreground shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-semibold">Tu Pedido</h2>
              {branch && (
                <p className="text-xs text-muted-foreground">{branch.name}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              setCompletedOrder(null);
              setErrorMessage(null);
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {completedOrder ? (
            <div className="space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6 shrink-0" />
                <div>
                  <h3 className="font-semibold">Pedido registrado</h3>
                  <p className="font-mono text-xs">{completedOrder.code}</p>
                </div>
              </div>

              <div className="space-y-1 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Sede:</span>{" "}
                  {completedOrder.branch?.name}
                </p>
                <p>
                  <span className="font-medium text-foreground">Total:</span>{" "}
                  {cart.currencySymbol} {completedOrder.total.toFixed(2)}
                </p>
                <p>
                  <span className="font-medium text-foreground">Método:</span>{" "}
                  {completedOrder.checkout_method === "whatsapp"
                    ? "Confirmación por WhatsApp"
                    : "Pasarela de Pagos"}
                </p>
              </div>

              {completedOrder.checkout_method === "whatsapp" &&
                completedOrder.whatsapp_url && (
                  <a
                    href={completedOrder.whatsapp_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Enviar pedido por WhatsApp</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

              {completedOrder.checkout_method === "gateway" &&
                completedOrder.gateway && (
                  <div className="space-y-2 rounded-lg border border-border bg-card p-3.5 text-xs">
                    <p className="font-semibold text-foreground">
                      Intento de pago generado
                    </p>
                    <p>
                      Referencia:{" "}
                      <span className="font-mono font-medium">
                        {completedOrder.gateway.payment_reference}
                      </span>
                    </p>
                    <p>
                      Estado:{" "}
                      <span className="font-medium uppercase">
                        {completedOrder.gateway.status}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      Guarda tu código de pedido para seguimiento mientras se
                      confirma la operación en caja/pasarela.
                    </p>
                  </div>
                )}

              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href={`/seguimiento?codigo=${encodeURIComponent(completedOrder.code)}`}
                  onClick={() => {
                    setDrawerOpen(false);
                    setCompletedOrder(null);
                  }}
                  className="inline-flex w-full items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-accent"
                >
                  Ver seguimiento del pedido
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setCompletedOrder(null);
                    setDrawerOpen(false);
                  }}
                >
                  Seguir explorando
                </Button>
              </div>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-muted-foreground/50" />
              <p className="text-sm font-medium">Tu carrito está vacío</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Elige una sucursal en nuestra carta para agregar tus platos
                favoritos.
              </p>
              <Link
                href="/carta"
                onClick={() => setDrawerOpen(false)}
                className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Ir a la carta
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                {cart.items.map((line) => (
                  <div
                    key={line.lineKey}
                    className="rounded-lg border border-border p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{line.name}</p>
                        {line.modifiers.length > 0 && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {line.modifiers
                              .map((m) => m.option_name)
                              .join(", ")}
                          </p>
                        )}
                        {line.notes && (
                          <p className="mt-0.5 text-xs italic text-muted-foreground">
                            Nota: {line.notes}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(line.lineKey)}
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 rounded-md border border-border px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(line.lineKey, line.quantity - 1)
                          }
                          className="p-0.5 hover:text-primary"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-xs font-semibold">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(line.lineKey, line.quantity + 1)
                          }
                          className="p-0.5 hover:text-primary"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold">
                        {cart.currencySymbol}{" "}
                        {calculateCartLineTotal(line).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg bg-muted/60 p-3.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Productos ({totalItems})
                  </span>
                  <span className="text-base font-bold">
                    {cart.currencySymbol} {totalAmount.toFixed(2)}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Precios incluyen impuestos vigentes según la sede elegida.
                </p>
              </div>

              {errorMessage && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {errorMessage}
                </div>
              )}

              <form
                onSubmit={(event) => void handleCheckoutSubmit(event)}
                className="space-y-3.5"
              >
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    Modalidad de entrega
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {pickupAllowed && (
                      <button
                        type="button"
                        onClick={() => setSelectedFulfillment("pickup")}
                        className={`rounded-md border px-3 py-2 text-xs font-medium ${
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
                        onClick={() => setSelectedFulfillment("delivery")}
                        className={`rounded-md border px-3 py-2 text-xs font-medium ${
                          effectiveFulfillment === "delivery"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background hover:bg-accent"
                        }`}
                      >
                        Delivery
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    ¿Cómo deseas finalizar tu pedido?
                  </p>
                  {!whatsappEnabled && !gatewayEnabled ? (
                    <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                      Esta sede no tiene canales de pedido online habilitados en
                      este momento.
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      {whatsappEnabled && (
                        <button
                          type="button"
                          onClick={() => setSelectedCheckout("whatsapp")}
                          className={`flex items-center gap-3 rounded-lg border p-3 text-left text-xs transition-colors ${
                            effectiveCheckout === "whatsapp"
                              ? "border-emerald-600 bg-emerald-500/10"
                              : "border-border hover:bg-accent"
                          }`}
                        >
                          <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                          <div>
                            <p className="font-semibold text-foreground">
                              Opción 1: Enviar pedido por WhatsApp
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Confirmas directo con la sede y coordinas el pago.
                            </p>
                          </div>
                        </button>
                      )}

                      {gatewayEnabled && (
                        <button
                          type="button"
                          onClick={() => setSelectedCheckout("gateway")}
                          className={`flex items-center gap-3 rounded-lg border p-3 text-left text-xs transition-colors ${
                            effectiveCheckout === "gateway"
                              ? "border-primary bg-primary/10"
                              : "border-border hover:bg-accent"
                          }`}
                        >
                          <CreditCard className="h-4 w-4 shrink-0 text-primary" />
                          <div>
                            <p className="font-semibold text-foreground">
                              Opción 2: Pagar con Pasarela en Línea
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Genera tu orden e intención de pago digital.
                            </p>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="Tu nombre completo *"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="Teléfono / WhatsApp *"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    placeholder="Correo electrónico (opcional)"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                  {effectiveFulfillment === "delivery" && (
                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(event) =>
                        setDeliveryAddress(event.target.value)
                      }
                      placeholder="Dirección de entrega y referencia *"
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    />
                  )}
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Indicaciones adicionales (opcional)"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={submitting || !effectiveCheckout}
                >
                  {submitting
                    ? "Procesando pedido..."
                    : effectiveCheckout === "whatsapp"
                      ? `Confirmar y abrir WhatsApp (${cart.currencySymbol} ${totalAmount.toFixed(2)})`
                      : `Generar orden de pago (${cart.currencySymbol} ${totalAmount.toFixed(2)})`}
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
