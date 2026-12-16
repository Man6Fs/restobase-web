export type PaymentMethodCode =
  | "cash"
  | "card"
  | "yape_plin"
  | "transfer"
  | "gateway";

export type CashRegisterStatus = "open" | "closed";
export type CashMovementType = "sale" | "expense";
export type CashMovementStatus = "active" | "voided";

export interface CashRegisterSummary {
  opening_amount: number;
  sales_by_method: Record<PaymentMethodCode, number>;
  total_sales: number;
  total_expenses: number;
  cash_expenses: number;
  expected_cash_amount: number;
  net_total: number;
  active_movements_count: number;
  voided_movements_count: number;
}

export interface CashMovementItem {
  id: number;
  receipt_code: string;
  cash_register_id: number;
  branch_id: number;
  order_id: number | null;
  order_code: string | null;
  type: CashMovementType;
  payment_method: PaymentMethodCode;
  amount: number;
  tendered_amount: number | null;
  change_amount: number;
  reference: string | null;
  concept: string;
  status: CashMovementStatus;
  user_name: string | null;
  voided_by_name: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string | null;
}

export interface CashRegisterItem {
  id: number;
  code: string;
  branch_id: number;
  branch: {
    id: number;
    name: string;
    slug: string;
  } | null;
  opened_by: {
    id: number;
    name: string;
  } | null;
  closed_by: {
    id: number;
    name: string;
  } | null;
  status: CashRegisterStatus;
  opening_amount: number;
  expected_cash_amount: number;
  declared_cash_amount: number | null;
  cash_difference: number | null;
  opening_notes: string | null;
  closing_notes: string | null;
  opened_at: string;
  closed_at: string | null;
  summary: CashRegisterSummary;
  movements?: CashMovementItem[];
}

export interface OpenCashRegisterPayload {
  branch_id: number;
  opening_amount: number;
  opening_notes?: string | null;
}

export interface PaymentLineInput {
  payment_method: PaymentMethodCode;
  amount: number;
  tendered_amount?: number | null;
  reference?: string | null;
}

export interface CollectOrderPayload {
  order_id: number;
  payments: PaymentLineInput[];
}

export interface RecordExpensePayload {
  payment_method: PaymentMethodCode;
  amount: number;
  concept: string;
  reference?: string | null;
}

export interface CloseCashRegisterPayload {
  declared_cash_amount: number;
  closing_notes?: string | null;
}

export interface PrintableReceiptData {
  receipt_code: string;
  type: CashMovementType;
  status: CashMovementStatus;
  void_reason: string | null;
  issued_at: string | null;
  restaurant: {
    name: string;
    tagline: string;
    currency_symbol: string;
  };
  branch: {
    name: string;
    address: string;
    phone: string | null;
  } | null;
  cashier: string | null;
  cash_register_code: string | null;
  payment: {
    method: PaymentMethodCode;
    amount: number;
    tendered_amount: number | null;
    change_amount: number;
    reference: string | null;
    concept: string;
  };
  order: {
    code: string;
    customer_name: string;
    dining_table: string | null;
    subtotal: number;
    tax_rate: number;
    tax_amount: number;
    total: number;
    paid_amount: number;
    payment_status: string;
    items: Array<{
      quantity: number;
      item_name: string;
      unit_price: number;
      line_total: number;
      selected_modifiers: Array<{ option_name: string }>;
    }>;
  } | null;
}
