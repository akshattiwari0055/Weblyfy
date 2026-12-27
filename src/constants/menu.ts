export const MENU_TYPE_OPTIONS = [
  { value: "all_day", label: "All Day" },
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "beverages", label: "Beverages" },
  { value: "special", label: "Special Menu" },
  { value: "custom", label: "Custom" },
] as const;

export type MenuTypeValue = (typeof MENU_TYPE_OPTIONS)[number]["value"];
export type MenuStatusValue = "draft" | "published" | "archived";

export const MENU_ITEM_TAGS = [
  { id: "veg", label: "Vegetarian", tone: "emerald" },
  { id: "vegan", label: "Vegan", tone: "emerald" },
  { id: "eggetarian", label: "Eggetarian", tone: "amber" },
  { id: "non_veg", label: "Non-Vegetarian", tone: "red" },
  { id: "jain", label: "Jain", tone: "emerald" },
  { id: "gluten_free", label: "Gluten-Free", tone: "blue" },
  { id: "spicy", label: "Spicy", tone: "red" },
  { id: "bestseller", label: "Bestseller", tone: "amber" },
  { id: "chefs_special", label: "Chef's Special", tone: "blue" },
  { id: "contains_allergens", label: "Contains Allergens", tone: "amber" },
] as const;

export const TAX_CATEGORIES = [
  { value: "standard_gst", label: "Standard Restaurant GST (5%)" },
  { value: "luxury_gst", label: "Hotel / Luxury Dining GST (18%)" },
  { value: "beverages_gst", label: "Beverages / Aerated GST (12%)" },
  { value: "exempt", label: "Tax Exempt (0%)" },
] as const;

export interface MenuRecord {
  id: string;
  organisation_id: string;
  name: string;
  description: string | null;
  menu_type: MenuTypeValue;
  status: MenuStatusValue;
  display_order: number;
  availability_schedule: {
    days: number[];
    start: string;
    end: string;
  };
  created_at: string;
  updated_at: string;
}

export interface MenuCategoryRecord {
  id: string;
  organisation_id: string;
  menu_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItemRecord {
  id: string;
  organisation_id: string;
  menu_id: string;
  category_id: string;
  name: string;
  short_description: string | null;
  detailed_description: string | null;
  image_url: string | null;
  display_order: number;
  tags: string[];
  base_price: number;
  discounted_price: number | null;
  tax_category: string;
  use_variant_pricing: boolean;
  is_available: boolean;
  availability_status: "available" | "out_of_stock" | "temporarily_unavailable";
  prep_time_minutes: number | null;
  calories: number | null;
  serving_size: string | null;
  allergen_info: string | null;
  created_at: string;
  updated_at: string;
}

export interface MenuItemVariantRecord {
  id: string;
  item_id: string;
  name: string;
  price: number;
  sku: string | null;
  is_available: boolean;
  display_order: number;
}

export interface ModifierOptionRecord {
  id: string;
  group_id: string;
  name: string;
  price: number;
  is_available: boolean;
  display_order: number;
}

export interface ModifierGroupRecord {
  id: string;
  organisation_id: string;
  item_id: string;
  name: string;
  is_required: boolean;
  min_selections: number;
  max_selections: number;
  display_order: number;
  options: ModifierOptionRecord[];
}

export interface OutletItemOverrideRecord {
  id: string;
  outlet_id: string;
  item_id: string;
  price_override: number | null;
  is_available: boolean;
}
