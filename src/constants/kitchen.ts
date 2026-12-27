import type { OrderStatus } from "@/constants/ordering";

export type KitchenStationType =
  | "main_kitchen"
  | "grill"
  | "bakery"
  | "beverage"
  | "dessert"
  | "custom";

export const STATION_TYPE_OPTIONS: Array<{
  value: KitchenStationType;
  label: string;
}> = [
  { value: "main_kitchen", label: "Main Kitchen" },
  { value: "grill", label: "Grill" },
  { value: "bakery", label: "Bakery" },
  { value: "beverage", label: "Beverage Counter" },
  { value: "dessert", label: "Dessert Station" },
  { value: "custom", label: "Custom Station" },
];

export interface KitchenStationRecord {
  id: string;
  organisation_id: string;
  outlet_id: string;
  name: string;
  station_type: KitchenStationType;
  is_default: boolean;
  is_active: boolean;
  display_order: number;
}

export interface KitchenPreferencesRecord {
  id: string;
  outlet_id: string;
  default_prep_target_minutes: number;
  urgent_threshold_minutes: number;
  sound_enabled: boolean;
  sound_volume: number;
  play_ready_sound: boolean;
}

export interface KitchenOrderItemRow {
  id: string;
  menu_item_id: string;
  item_name: string;
  variant_name: string | null;
  quantity: number;
  special_instructions: string | null;
  modifiers: Array<{
    group_name: string;
    option_name: string;
  }>;
  tags: string[];
  allergen_info: string | null;
  prep_time_minutes: number | null;
  station_id: string | null;
  station_name: string | null;
  kitchen_status: "pending" | "preparing" | "ready";
}

export interface KitchenOrderCard {
  id: string;
  order_number: string;
  table_number: string;
  section_name: string;
  status: OrderStatus;
  special_instructions: string | null;
  customer_name: string | null;
  created_at: string;
  accepted_at: string | null;
  prep_started_at: string | null;
  ready_at: string | null;
  is_delayed: boolean;
  delay_reason: string | null;
  target_prep_minutes: number;
  items: KitchenOrderItemRow[];
}

export interface KitchenHistoryRow {
  id: string;
  order_number: string;
  table_number: string;
  status: OrderStatus;
  created_at: string;
  prep_started_at: string | null;
  ready_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  rejection_reason: string | null;
  item_count: number;
  total_amount: number;
  currency: string;
}

export interface KitchenMenuItemOption {
  id: string;
  name: string;
  category_name: string;
  assigned_station_id: string | null;
}
