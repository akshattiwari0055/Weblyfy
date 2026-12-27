export const RESERVED_BUSINESS_SLUGS = new Set([
  "admin",
  "api",
  "auth",
  "b",
  "bill",
  "customer",
  "dashboard",
  "feedback",
  "forgot-password",
  "kitchen",
  "login",
  "menu",
  "onboarding",
  "order",
  "overview",
  "pending-approval",
  "pos",
  "pricing",
  "register",
  "reset-password",
  "staff",
  "support",
  "weblyfy",
  "www",
]);

export const APPROVED_ACCENT_COLORS = [
  { label: "Coral Rose", value: "#E62E4D" },
  { label: "Royal Blue", value: "#2563EB" },
  { label: "Emerald", value: "#059669" },
  { label: "Warm Amber", value: "#D97706" },
  { label: "Slate Ink", value: "#111827" },
] as const;

export type BusinessDisplayStyle = "modern" | "minimal" | "warm";
export type QrPosterTemplate = "minimal" | "marketing" | "branded";

export function normalizeBusinessSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function isReservedBusinessSlug(slug: string): boolean {
  return RESERVED_BUSINESS_SLUGS.has(slug.toLowerCase().trim());
}

export function isBusinessOpenNow(
  hours: Array<{
    day_of_week: number;
    is_open: boolean;
    slots: Array<{ open: string; close: string }>;
  }>,
  timezone = "Asia/Kolkata"
): boolean {
  if (!hours || hours.length === 0) return true;
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const wd = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? "12");
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const currentMins = hh * 60 + mm;
    const dayIdx = weekdayMap[wd] ?? 1;

    const today = hours.find((h) => h.day_of_week === dayIdx);
    if (!today || !today.is_open) return false;
    if (!Array.isArray(today.slots) || today.slots.length === 0) return true;

    return today.slots.some((s) => {
      const [oh, om] = s.open.split(":").map(Number);
      const [ch, cm] = s.close.split(":").map(Number);
      const start = oh * 60 + om;
      const end = ch * 60 + cm;
      return currentMins >= start && currentMins <= end;
    });
  } catch {
    return true;
  }
}

export interface PublicBusinessPagePayload {
  redirect_slug?: string;
  name: string;
  slug: string;
  business_mode: "lite" | "pro";
  business_type: string;
  interaction_mode: "ordering" | "booking" | "both" | "enquiry";
  verified: boolean;
  description: string | null;
  logo_url: string | null;
  cover_image_url: string | null;
  accent_color: string;
  display_style: BusinessDisplayStyle;
  temporarily_unavailable: boolean;
  accepting_orders: boolean;
  accepting_bookings: boolean;
  whatsapp_enabled: boolean;
  whatsapp_number: string | null;
  hide_out_of_stock: boolean;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  timezone: string;
  instagram_url: string | null;
  facebook_url: string | null;
  fulfilment?: {
    pickup_enabled: boolean;
    delivery_enabled: boolean;
    dine_in_enabled: boolean;
    pickup_instructions: string | null;
    estimated_prep_minutes: number;
    delivery_fee: number;
    packing_charge?: number;
    free_delivery_above: number | null;
    service_area_cities: string[];
    service_area_postal_codes: string[];
    tax_percentage: number;
    pay_at_shop_enabled: boolean;
    cod_enabled: boolean;
    online_payment_enabled: boolean;
  };
  booking_config?: {
    auto_confirm: boolean;
    cancellation_hours: number;
    working_days: number[];
    open_time: string;
    close_time: string;
    slot_duration_minutes: number;
    advance_booking_days: number;
    min_notice_minutes: number;
  };
  hours: Array<{
    day_of_week: number;
    is_open: boolean;
    slots: Array<{ open: string; close: string }>;
  }>;
  categories: Array<{
    id: string;
    name: string;
    description: string | null;
    display_order: number;
  }>;
  items: Array<{
    id: string;
    category_id: string;
    name: string;
    short_description: string | null;
    detailed_description?: string | null;
    image_url: string | null;
    base_price: number;
    discounted_price: number | null;
    preparation_time_mins?: number | null;
    is_available: boolean;
    availability_status: string;
    tags: string[];
    is_featured: boolean;
    variants?: Array<{
      id: string;
      name: string;
      price: number;
      is_available: boolean;
    }>;
    modifier_groups?: Array<{
      id: string;
      name: string;
      is_required: boolean;
      min_selections: number;
      max_selections: number;
      options: Array<{
        id: string;
        name: string;
        price: number;
        is_available: boolean;
      }>;
    }>;
  }>;
}
