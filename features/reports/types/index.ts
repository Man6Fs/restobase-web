import type { PaymentMethodCode } from "@/features/finance/types";

export interface ReportFilterParams {
  branch_id?: number;
  date_from?: string;
  date_to?: string;
  channel?: string;
  payment_method?: string;
}

export interface DailySeriesPoint {
  date: string;
  orders_count: number;
  gross_sales: number;
  collected_sales: number;
  expenses: number;
  net_cash_flow: number;
}

export interface BranchSalesRow {
  branch_id: number;
  branch_name: string;
  orders_count: number;
  gross_sales: number;
  paid_amount: number;
}

export interface ChannelSalesRow {
  channel: string;
  orders_count: number;
  gross_sales: number;
}

export interface PaymentMethodSummaryRow {
  payment_method: PaymentMethodCode;
  movements_count: number;
  total_amount: number;
}

export interface TopProductRow {
  menu_item_id: number;
  sku: string;
  item_name: string;
  total_quantity: number;
  total_revenue: number;
}

export interface SalesReportData {
  restaurant: {
    name: string;
    currency_code: string;
    currency_symbol: string;
  };
  filters: {
    date_from: string;
    date_to: string;
    branch_id: number | null;
    branch_name: string;
    channel: string | null;
    payment_method: string | null;
  };
  kpis: {
    total_orders: number;
    cancelled_orders: number;
    gross_sales: number;
    collected_sales: number;
    total_expenses: number;
    net_cash_flow: number;
    average_ticket: number;
    pending_collection: number;
  };
  daily_series: DailySeriesPoint[];
  by_branch: BranchSalesRow[];
  by_channel: ChannelSalesRow[];
  by_payment_method: PaymentMethodSummaryRow[];
  top_products: TopProductRow[];
  cash_registers_summary: {
    total_shifts: number;
    open_shifts: number;
    closed_shifts: number;
    total_cash_difference: number;
  };
  generated_at: string;
}

export interface DashboardSummaryData extends SalesReportData {
  live_operations: {
    tables_total: number;
    tables_occupied: number;
    tables_reserved: number;
    tables_available: number;
    active_orders: number;
    kitchen_queue: number;
    today_reservations: number;
    open_cash_registers: number;
    pending_reviews: number;
  };
}
