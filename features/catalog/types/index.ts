export interface BranchItem {
  id: number;
  code: string;
  name: string;
  slug: string;
  address: string;
  city: string | null;
  phone: string | null;
  whatsapp_number: string;
  email: string | null;
  map_url: string | null;
  opening_hours: Record<string, string>;
  seating_capacity: number;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
  dine_in_enabled: boolean;
  whatsapp_checkout_enabled: boolean;
  gateway_checkout_enabled: boolean;
  is_active: boolean;
  created_at: string | null;
}

export interface SaveBranchPayload {
  code: string;
  name: string;
  slug?: string;
  address: string;
  city?: string | null;
  phone?: string | null;
  whatsapp_number: string;
  email?: string | null;
  map_url?: string | null;
  opening_hours?: Record<string, string>;
  seating_capacity?: number;
  delivery_enabled?: boolean;
  pickup_enabled?: boolean;
  dine_in_enabled?: boolean;
  whatsapp_checkout_enabled?: boolean;
  gateway_checkout_enabled?: boolean;
  is_active?: boolean;
}

export interface MenuCategoryItem {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  items_count?: number;
}

export interface SaveMenuCategoryPayload {
  name: string;
  slug?: string;
  description?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export interface ModifierOptionItem {
  id?: number;
  name: string;
  price_adjustment: number;
  sort_order?: number;
  is_active?: boolean;
}

export interface ModifierGroupItem {
  id: number;
  name: string;
  description: string | null;
  selection_type: "single" | "multiple";
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  is_active: boolean;
  options: ModifierOptionItem[];
}

export interface SaveModifierGroupPayload {
  name: string;
  description?: string | null;
  selection_type: "single" | "multiple";
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  is_active: boolean;
  options: Array<{
    name: string;
    price_adjustment: number;
    sort_order?: number;
    is_active?: boolean;
  }>;
}

export interface BranchMenuPriceItem {
  id?: number;
  branch_id: number;
  branch_name?: string | null;
  branch_slug?: string | null;
  price: number;
  is_available: boolean;
  daily_stock: number | null;
}

export interface MenuItemRecord {
  id: number;
  menu_category_id: number;
  category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  sku: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  base_price: number;
  image_url: string | null;
  dietary_tags: string[];
  is_featured: boolean;
  is_combo: boolean;
  sort_order: number;
  is_active: boolean;
  modifier_groups: ModifierGroupItem[];
  branch_prices: BranchMenuPriceItem[];
}

export interface SaveMenuItemPayload {
  menu_category_id: number;
  sku: string;
  name: string;
  slug?: string;
  short_description?: string | null;
  description?: string | null;
  base_price: number;
  image_url?: string | null;
  dietary_tags?: string[];
  is_featured?: boolean;
  is_combo?: boolean;
  sort_order?: number;
  is_active?: boolean;
  modifier_group_ids?: number[];
  branch_prices?: Array<{
    branch_id: number;
    price: number;
    is_available: boolean;
    daily_stock: number | null;
  }>;
}
