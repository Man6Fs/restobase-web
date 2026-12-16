import type { BranchItem } from "@/features/catalog/types";
import type { CmsSectionItem } from "@/features/cms/types";

export interface PublicSiteSettings {
  restaurant_name?: string;
  restaurant_tagline?: string;
  currency_code?: string;
  currency_symbol?: string;
  tax_rate?: number;
  checkout_whatsapp_enabled?: boolean;
  checkout_gateway_enabled?: boolean;
  default_whatsapp_number?: string;
  claims_book_enabled?: boolean;
  [key: string]: unknown;
}

export interface PublicSiteConfig {
  settings: PublicSiteSettings;
  sections: Record<string, CmsSectionItem>;
  branches: BranchItem[];
}

export interface PublicModifierOption {
  id: number;
  name: string;
  price_adjustment: number;
}

export interface PublicModifierGroup {
  id: number;
  name: string;
  description: string | null;
  selection_type: "single" | "multiple";
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  options: PublicModifierOption[];
}

export interface PublicMenuItem {
  id: number;
  sku: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  price: number;
  base_price: number;
  daily_stock: number | null;
  image_url: string | null;
  dietary_tags: string[];
  is_featured: boolean;
  is_combo: boolean;
  modifier_groups: PublicModifierGroup[];
}

export interface PublicMenuCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  items: PublicMenuItem[];
}

export interface PublicBranchCheckoutConfig {
  currency_code: string;
  currency_symbol: string;
  whatsapp_enabled: boolean;
  gateway_enabled: boolean;
}

export interface PublicBranchMenuData {
  branch: BranchItem;
  checkout: PublicBranchCheckoutConfig;
  categories: PublicMenuCategory[];
}

export interface PublicReviewItem {
  id: number;
  branch_id: number;
  branch_name: string | null;
  customer_name: string;
  rating: number;
  comment: string;
  created_at: string | null;
}

export interface PublicReviewsResponse {
  data: PublicReviewItem[];
  meta: {
    total: number;
    average_rating: number;
  };
}

export interface CreatePublicReviewPayload {
  branch_id: number;
  customer_name: string;
  customer_email?: string | null;
  rating: number;
  comment: string;
}

export interface CreatePublicOrderPayload {
  branch_id: number;
  fulfillment_type: "delivery" | "pickup";
  checkout_method: "whatsapp" | "gateway";
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  delivery_address?: string | null;
  notes?: string | null;
  items: Array<{
    menu_item_id: number;
    quantity: number;
    modifier_option_ids: number[];
    notes?: string | null;
  }>;
}

export interface PublicOrderItemRecord {
  id: number;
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
}

export interface PublicOrderRecord {
  code: string;
  status: string;
  channel: string;
  fulfillment_type: "delivery" | "pickup";
  checkout_method: "whatsapp" | "gateway";
  payment_status: string;
  payment_reference: string | null;
  customer_name: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  currency_code: string;
  whatsapp_url: string | null;
  gateway: {
    provider: string;
    payment_reference: string;
    status: string;
    amount: number;
    currency_code: string;
    branch_code: string;
    expires_at: string;
  } | null;
  branch: {
    id: number;
    name: string;
    slug: string;
    address: string;
    whatsapp_number: string;
  } | null;
  items: PublicOrderItemRecord[];
  created_at: string | null;
}

export interface CartModifierSelection {
  group_id: number;
  group_name: string;
  option_id: number;
  option_name: string;
  price_adjustment: number;
}

export interface CartLineItem {
  lineKey: string;
  menuItemId: number;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
  modifiers: CartModifierSelection[];
  notes: string;
}

export interface CartBranchRef {
  id: number;
  name: string;
  slug: string;
  whatsapp_number: string;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  whatsapp_checkout_enabled: boolean;
  gateway_checkout_enabled: boolean;
}

export interface CartSnapshot {
  branch: CartBranchRef | null;
  currencySymbol: string;
  items: CartLineItem[];
}
