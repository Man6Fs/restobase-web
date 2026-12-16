import type { PaymentMethodCode } from "../types";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodCode, string> = {
  cash: "Efectivo",
  card: "Tarjeta (POS)",
  yape_plin: "Yape / Plin",
  transfer: "Transferencia",
  gateway: "Pasarela en línea",
};

export const PAYMENT_METHODS_LIST: Array<{
  code: PaymentMethodCode;
  label: string;
}> = [
  { code: "cash", label: "Efectivo" },
  { code: "yape_plin", label: "Yape / Plin" },
  { code: "card", label: "Tarjeta (POS)" },
  { code: "transfer", label: "Transferencia" },
  { code: "gateway", label: "Pasarela en línea" },
];
