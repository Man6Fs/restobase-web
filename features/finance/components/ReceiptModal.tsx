"use client";

import { Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PrintableReceiptData } from "../types";
import { PAYMENT_METHOD_LABELS } from "../utils/labels";

interface ReceiptModalProps {
  receipt: PrintableReceiptData | null;
  onClose: () => void;
}

export function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  if (!receipt) {
    return null;
  }

  const symbol = receipt.restaurant.currency_symbol || "S/";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:bg-white print:p-0">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col rounded-xl border border-border bg-card shadow-xl print:max-h-none print:border-0 print:shadow-none">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5 print:hidden">
          <h2 className="text-sm font-semibold">
            Comprobante {receipt.receipt_code}
          </h2>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
            >
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Imprimir
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-muted-foreground hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6 font-mono text-xs">
          <div className="border-b border-dashed border-border pb-3 text-center">
            <p className="text-base font-bold">{receipt.restaurant.name}</p>
            {receipt.branch && (
              <>
                <p className="mt-0.5">{receipt.branch.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {receipt.branch.address}
                </p>
                {receipt.branch.phone && (
                  <p className="text-[11px] text-muted-foreground">
                    Tel: {receipt.branch.phone}
                  </p>
                )}
              </>
            )}
            <p className="mt-2 font-bold">
              {receipt.type === "expense"
                ? "VALE DE EGRESO DE CAJA"
                : "COMPROBANTE INTERNO DE PAGO"}
            </p>
            <p className="text-sm font-bold">{receipt.receipt_code}</p>
            {receipt.status === "voided" && (
              <p className="mt-1 rounded bg-destructive/15 px-2 py-0.5 font-bold text-destructive">
                ANULADO — {receipt.void_reason}
              </p>
            )}
          </div>

          <div className="space-y-1 border-b border-dashed border-border pb-3">
            <p>
              Fecha:{" "}
              {receipt.issued_at
                ? new Date(receipt.issued_at).toLocaleString("es-PE")
                : "—"}
            </p>
            <p>Caja: {receipt.cash_register_code ?? "—"}</p>
            <p>Cajero: {receipt.cashier ?? "—"}</p>
            {receipt.order && (
              <>
                <p>Pedido: {receipt.order.code}</p>
                <p>Cliente: {receipt.order.customer_name}</p>
                {receipt.order.dining_table && (
                  <p>Mesa: {receipt.order.dining_table}</p>
                )}
              </>
            )}
          </div>

          {receipt.order && receipt.order.items.length > 0 && (
            <div className="space-y-1.5 border-b border-dashed border-border pb-3">
              <p className="font-bold">DETALLE DEL CONSUMO</p>
              {receipt.order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <div>
                    <p>
                      {item.quantity}x {item.item_name}
                    </p>
                    {item.selected_modifiers.length > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        +{" "}
                        {item.selected_modifiers
                          .map((m) => m.option_name)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0">
                    {symbol} {item.line_total.toFixed(2)}
                  </span>
                </div>
              ))}

              <div className="mt-2 space-y-0.5 border-t border-dotted border-border pt-2">
                <div className="flex justify-between">
                  <span>Op. Gravada</span>
                  <span>
                    {symbol} {receipt.order.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>IGV ({receipt.order.tax_rate}%)</span>
                  <span>
                    {symbol} {receipt.order.tax_amount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>TOTAL PEDIDO</span>
                  <span>
                    {symbol} {receipt.order.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <p className="font-bold">DETALLE DEL MOVIMIENTO</p>
            <p>Concepto: {receipt.payment.concept}</p>
            <p>
              Medio: {PAYMENT_METHOD_LABELS[receipt.payment.method]}
              {receipt.payment.reference
                ? ` (Ref: ${receipt.payment.reference})`
                : ""}
            </p>
            <div className="flex justify-between text-sm font-bold">
              <span>IMPORTE</span>
              <span>
                {symbol} {receipt.payment.amount.toFixed(2)}
              </span>
            </div>
            {receipt.payment.method === "cash" &&
              receipt.payment.tendered_amount !== null && (
                <>
                  <div className="flex justify-between">
                    <span>Recibido</span>
                    <span>
                      {symbol} {receipt.payment.tendered_amount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Vuelto</span>
                    <span>
                      {symbol} {receipt.payment.change_amount.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
