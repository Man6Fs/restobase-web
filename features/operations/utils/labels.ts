import type {
  DiningTableStatus,
  KitchenItemStatus,
  OrderStatus,
  ReservationStatus,
} from "../types";

export const TABLE_STATUS_LABELS: Record<DiningTableStatus, string> = {
  available: "Libre",
  occupied: "Ocupada",
  reserved: "Reservada",
  cleaning: "En limpieza",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_whatsapp: "Pend. WhatsApp",
  pending_payment: "Pend. Pago",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo",
  delivered: "Entregado",
  cancelled: "Anulado",
};

export const ORDER_CHANNEL_LABELS: Record<string, string> = {
  salon: "Salón",
  pickup_internal: "Mostrador / Recojo",
  delivery_internal: "Delivery interno",
  web_whatsapp: "Web → WhatsApp",
  web_gateway: "Web → Pasarela",
};

export const FULFILLMENT_LABELS: Record<string, string> = {
  dine_in: "Salón",
  pickup: "Recojo",
  delivery: "Delivery",
};

export const KITCHEN_STATUS_LABELS: Record<KitchenItemStatus, string> = {
  pending: "Pendiente",
  preparing: "En cocina",
  ready: "Listo",
  served: "Servido",
};

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  seated: "En mesa",
  completed: "Completada",
  cancelled: "Cancelada",
  no_show: "No asistió",
};
