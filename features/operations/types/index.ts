export type DiningTableStatus = "available" | "occupied" | "reserved" | "cleaning";

export type OrderStatus =
  | "pending_whatsapp"
  | "pending_payment"
  | "confirmed"
  | "preparing"
  | "ready"
  | "delivered"
  | "cancelled";

export type KitchenItemStatus = "pending" | "preparing" | "ready" | "served";

export type ReservationStatus =
  | "pending"
  | "confirmed"
  | "seated"
  | "completed"
  | "cancelled"
  | "no_show";

export interface DiningTableItem {
  id: number;
  branch_id: number;
  branch_name: string | null;
  zone: string;
  code: string;
  name: string;
  capacity: number;
  status: DiningTableStatus;
  is_active: boolean;
  active_order: {
    id: number;
    code: string;
    status: OrderStatus;
    payment_status: string;
    total: number;
    customer_name: string;
    created_at: string | null;
  } | null;
}

export interface SaveDiningTablePayload {
  branch_id: number;
  zone: string;
  code: string;
  name: string;
  capacity: number;
  status?: DiningTableStatus;
  is_active?: boolean;
}

export interface OrderItemLine {
  id: number;
  round_number: number;
  menu_item_id: number;
  item_name: string;
  sku: string;
  quantity: number;
  unit_price: number;
  modifiers_total: number;
  line_total: number;
  selected_modifiers: Array<{
    group_id: number;
    group_name: string;
    option_id: number;
    option_name: string;
    price_adjustment: number;
  }>;
  notes: string | null;
  kitchen_status: KitchenItemStatus;
  sent_to_kitchen_at: string | null;
  ready_at: string | null;
}

export interface OrderStatusHistoryEntry {
  id: number;
  from_status: string | null;
  to_status: string;
  notes: string | null;
  user_name: string | null;
  created_at: string;
}

export interface InternalOrderRecord {
  id: number;
  code: string;
  branch_id: number;
  branch: {
    id: number;
    name: string;
    slug: string;
  } | null;
  dining_table_id: number | null;
  dining_table: {
    id: number;
    code: string;
    name: string;
    zone: string;
  } | null;
  created_by: {
    id: number;
    name: string;
  } | null;
  channel: string;
  fulfillment_type: "dine_in" | "pickup" | "delivery";
  checkout_method: string;
  status: OrderStatus;
  payment_status: string;
  payment_reference: string | null;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  delivery_address: string | null;
  notes: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  paid_amount: number;
  pending_balance: number;
  currency_code: string;
  elapsed_minutes: number;
  items: OrderItemLine[];
  status_histories?: OrderStatusHistoryEntry[];
  created_at: string | null;
  updated_at: string | null;
}

export interface OrderItemInputPayload {
  menu_item_id: number;
  quantity: number;
  modifier_option_ids: number[];
  notes?: string | null;
}

export interface CreateInternalOrderPayload {
  branch_id: number;
  fulfillment_type: "dine_in" | "pickup" | "delivery";
  dining_table_id?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  delivery_address?: string | null;
  notes?: string | null;
  items: OrderItemInputPayload[];
}

export interface ReservationItem {
  id: number;
  code: string;
  branch_id: number;
  branch: {
    id: number;
    name: string;
    slug: string;
    address: string;
  } | null;
  dining_table_id: number | null;
  dining_table: {
    id: number;
    code: string;
    name: string;
    zone: string;
    capacity: number;
  } | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  party_size: number;
  reservation_date: string;
  start_time: string;
  end_time: string;
  status: ReservationStatus;
  notes: string | null;
  created_at: string | null;
}

export interface CreateReservationPayload {
  branch_id: number;
  dining_table_id?: number | null;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  party_size: number;
  reservation_date: string;
  start_time: string;
  end_time?: string | null;
  notes?: string | null;
}

export interface ReservationAvailabilitySlot {
  start_time: string;
  end_time: string;
  is_available: boolean;
  available_tables_count: number;
}

export interface ReservationAvailabilityData {
  branch_id: number;
  branch_name: string;
  date: string;
  party_size: number;
  duration_minutes: number;
  slots: ReservationAvailabilitySlot[];
}
