import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface LiteOrderTrackingPayload {
  order_token: string;
  order_number: string;
  fulfilment_type: "pickup" | "delivery" | "dine_in";
  lite_status:
    | "new"
    | "accepted"
    | "preparing"
    | "ready"
    | "out_for_delivery"
    | "completed"
    | "rejected"
    | "cancelled";
  payment_method: "pay_at_shop" | "cod" | "online" | "other";
  payment_status: "unpaid" | "pending" | "paid" | "failed" | "refunded";
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  packing_fee?: number;
  wants_packing?: boolean;
  total_amount: number;
  currency: string;
  estimated_prep_minutes: number | null;
  customer_name: string | null;
  special_instructions: string | null;
  created_at: string;
  updated_at: string;
  business: {
    name: string;
    slug: string;
    phone: string | null;
    logo_url: string | null;
  };
  items: Array<{
    name: string;
    variant_name: string | null;
    quantity: number;
    unit_price: number;
    modifiers_unit_total: number;
    line_total: number;
    special_instructions: string | null;
    modifiers: Array<{ name: string; price: number }>;
  }>;
  timeline: Array<{
    status: string;
    notes: string | null;
    created_at: string;
  }>;
}

export interface LiteBookingTrackingPayload {
  booking_token: string;
  booking_number: string;
  service_name: string;
  service_price: number;
  duration_minutes: number;
  booking_date: string;
  slot_start_time: string;
  slot_end_time: string;
  customer_name: string;
  status:
    | "pending"
    | "confirmed"
    | "rejected"
    | "in_progress"
    | "completed"
    | "cancelled"
    | "no_show";
  payment_method: string;
  payment_status: string;
  notes: string | null;
  cancellation_hours: number;
  created_at: string;
  business: {
    name: string;
    slug: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    logo_url: string | null;
  };
  timeline: Array<{
    status: string;
    notes: string | null;
    created_at: string;
  }>;
}

export async function getLiteOrderByToken(
  orderToken: string
): Promise<LiteOrderTrackingPayload | null> {
  if (!orderToken || orderToken.trim().length < 12) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_lite_order_by_token", {
    p_order_token: orderToken.trim(),
  });

  if (error || !data) return null;
  return data as LiteOrderTrackingPayload;
}

export async function getLiteBookingByToken(
  bookingToken: string
): Promise<LiteBookingTrackingPayload | null> {
  if (!bookingToken || bookingToken.trim().length < 12) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("get_lite_booking_by_token", {
    p_booking_token: bookingToken.trim(),
  });

  if (error || !data) return null;
  return data as LiteBookingTrackingPayload;
}

export async function getOwnerLiteOrders(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("orders")
    .select(
      `
      id, order_token, order_number, order_source, fulfilment_type,
      customer_name, customer_phone, customer_email, special_instructions,
      delivery_address, status, lite_status, payment_method, payment_status,
      subtotal, tax_amount, delivery_fee, total_amount, currency,
      estimated_prep_minutes, created_at, updated_at,
      order_items (
        id, item_name_snapshot, variant_name_snapshot, quantity, line_total, special_instructions
      )
    `
    )
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false })
    .limit(60);

  return data ?? [];
}

export async function getOwnerLiteBookings(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { bookings: [], rules: null, settings: null };

  const [bookingsRes, rulesRes, settingsRes] = await Promise.all([
    supabase
      .from("lite_bookings")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("booking_date", { ascending: true })
      .order("slot_start_time", { ascending: true })
      .limit(80),
    supabase
      .from("booking_availability_rules")
      .select("*")
      .eq("organisation_id", organisationId)
      .maybeSingle(),
    supabase
      .from("business_page_settings")
      .select("*")
      .eq("organisation_id", organisationId)
      .maybeSingle(),
  ]);

  return {
    bookings: bookingsRes.data ?? [],
    rules: rulesRes.data,
    settings: settingsRes.data,
  };
}
