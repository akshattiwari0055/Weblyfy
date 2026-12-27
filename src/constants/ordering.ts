export type OrderStatus =
  | "received"
  | "confirmed"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

export type ServiceRequestType =
  | "call_waiter"
  | "request_water"
  | "request_bill"
  | "assistance";

export interface PublicOutletTableInfo {
  organisation_name: string;
  outlet_name: string;
  outlet_city: string | null;
  outlet_address: string | null;
  outlet_phone: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  accent_color: string;
  opening_hours_summary: string | null;
  section_name: string;
  table_number: string;
  capacity: number;
  table_status: string;
}

export interface PublicOutletSettings {
  currency: string;
  timezone: string;
  tax_label: string;
  tax_percentage: number;
  service_charge_enabled: boolean;
  service_charge_percentage: number;
  require_customer_name: boolean;
  require_customer_phone: boolean;
}

export interface PublicBusinessHour {
  day_of_week: number;
  is_open: boolean;
  slots: Array<{ open: string; close: string }>;
}

export interface PublicMenuItemVariant {
  id: string;
  name: string;
  price: number;
  is_available: boolean;
}

export interface PublicModifierOption {
  id: string;
  name: string;
  price: number;
  is_available: boolean;
}

export interface PublicModifierGroup {
  id: string;
  name: string;
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  options: PublicModifierOption[];
}

export interface PublicMenuItem {
  id: string;
  category_id: string;
  name: string;
  short_description: string | null;
  detailed_description: string | null;
  image_url: string | null;
  tags: string[];
  base_price: number;
  discounted_price: number | null;
  use_variant_pricing: boolean;
  is_orderable: boolean;
  availability_status: string;
  prep_time_minutes: number | null;
  calories: number | null;
  serving_size: string | null;
  allergen_info: string | null;
  variants: PublicMenuItemVariant[];
  modifier_groups: PublicModifierGroup[];
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  items: PublicMenuItem[];
}

export interface PublicMenu {
  id: string;
  name: string;
  description: string | null;
  menu_type: string;
  categories: PublicMenuCategory[];
}

export interface PublicMenuPayload {
  table: PublicOutletTableInfo;
  settings: PublicOutletSettings;
  is_open_now: boolean;
  business_hours: PublicBusinessHour[];
  menus: PublicMenu[];
}

export interface CartModifierSelection {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
}

export interface CartLineItem {
  cartKey: string;
  menuItemId: string;
  name: string;
  imageUrl: string | null;
  variantId: string | null;
  variantName: string | null;
  unitPrice: number;
  modifiers: CartModifierSelection[];
  quantity: number;
  specialInstructions: string;
}

export interface StoredTableCart {
  qrToken: string;
  tableSignature: string;
  items: CartLineItem[];
  updatedAt: string;
}

export interface PublicOrderItemModifier {
  group_name: string;
  option_name: string;
  price: number;
}

export interface PublicOrderItem {
  id: string;
  item_name: string;
  variant_name: string | null;
  unit_price: number;
  modifiers_unit_total: number;
  quantity: number;
  line_total: number;
  special_instructions: string | null;
  modifiers: PublicOrderItemModifier[];
}

export interface PublicOrderPayload {
  order_token: string;
  order_number: string;
  status: OrderStatus;
  currency: string;
  subtotal: number;
  discount_amount: number;
  tax_label: string;
  tax_percentage: number;
  tax_amount: number;
  service_charge_percentage: number;
  service_charge_amount: number;
  total_amount: number;
  customer_name: string | null;
  special_instructions: string | null;
  created_at: string;
  updated_at: string;
  organisation_name: string;
  outlet_name: string;
  table_number: string;
  items: PublicOrderItem[];
}

export const ORDER_TIMELINE_STEPS: Array<{
  status: OrderStatus;
  label: string;
  description: string;
}> = [
  {
    status: "received",
    label: "Order Received",
    description: "Sent to the restaurant system",
  },
  {
    status: "confirmed",
    label: "Confirmed",
    description: "Accepted by the restaurant team",
  },
  {
    status: "preparing",
    label: "Preparing",
    description: "Chef is preparing your dishes",
  },
  {
    status: "ready",
    label: "Ready",
    description: "Freshly plated and ready to serve",
  },
  {
    status: "served",
    label: "Served",
    description: "Delivered to your table",
  },
  {
    status: "completed",
    label: "Completed",
    description: "Thank you for dining with us",
  },
];

export const SERVICE_REQUEST_META: Array<{
  type: ServiceRequestType;
  label: string;
  description: string;
}> = [
  {
    type: "call_waiter",
    label: "Call Waiter",
    description: "Request your server at the table",
  },
  {
    type: "request_water",
    label: "Request Water",
    description: "Ask for drinking water refill",
  },
  {
    type: "request_bill",
    label: "Request Bill",
    description: "Ask for the table check",
  },
  {
    type: "assistance",
    label: "Need Assistance",
    description: "General help or cutlery request",
  },
];

export function formatMoney(amount: number, currency = "INR"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `₹${safeAmount.toFixed(2)}`;
  }
}

export function buildTableSignature(table: PublicOutletTableInfo): string {
  return `${table.organisation_name}::${table.outlet_name}::${table.table_number}`;
}
