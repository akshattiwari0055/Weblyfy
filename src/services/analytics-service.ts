import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeSalesMetrics } from "@/lib/utils/analytics-math";

export { computeSalesMetrics };

export interface AnalyticsFilter {
  organisationId: string;
  outletId?: string | null;
  days?: number;
}

export async function getOrganisationAnalytics({
  organisationId,
  outletId,
  days = 30,
}: AnalyticsFilter) {
  const supabase = await createSupabaseServerClient();
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceIso = since.toISOString();

  if (!supabase) {
    return {
      summary: computeSalesMetrics([], []),
      orders: [],
      orderItems: [],
      payments: [],
      outlets: [],
      customers: [],
      attendance: [],
      inventoryItems: [],
      wastageLogs: [],
      recipes: [],
      days,
    };
  }

  let ordersQ = supabase
    .from("orders")
    .select("id, outlet_id, order_number, order_type, status, subtotal, tax_amount, discount_amount, total_amount, customer_phone, created_at")
    .eq("organisation_id", organisationId)
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false });
  if (outletId) ordersQ = ordersQ.eq("outlet_id", outletId);

  let payQ = supabase
    .from("payments")
    .select("id, amount, payment_method, payment_status, created_at")
    .eq("organisation_id", organisationId)
    .gte("created_at", sinceIso);
  if (outletId) payQ = payQ.eq("outlet_id", outletId);

  let invQ = supabase
    .from("inventory_items")
    .select("id, name, unit, current_stock, reorder_level, average_cost, purchase_price")
    .eq("organisation_id", organisationId);
  if (outletId) invQ = invQ.eq("outlet_id", outletId);

  let wasteQ = supabase
    .from("inventory_wastage_logs")
    .select("id, wastage_type, estimated_loss, quantity, created_at")
    .eq("organisation_id", organisationId)
    .gte("created_at", sinceIso);
  if (outletId) wasteQ = wasteQ.eq("outlet_id", outletId);

  const [ordersRes, payRes, outletsRes, custRes, attRes, invRes, wasteRes, recRes] =
    await Promise.all([
      ordersQ,
      payQ,
      supabase
        .from("restaurant_outlets")
        .select("id, name")
        .eq("organisation_id", organisationId),
      supabase
        .from("customers")
        .select("id, full_name, total_orders, total_spent, loyalty_points, created_at")
        .eq("organisation_id", organisationId),
      supabase
        .from("staff_attendance")
        .select("id, status, check_in_time, check_out_time")
        .eq("organisation_id", organisationId)
        .gte("created_at", sinceIso),
      invQ,
      wasteQ,
      supabase
        .from("recipes")
        .select("id, menu_item_id, estimated_cost")
        .eq("organisation_id", organisationId),
    ]);

  const orders = (ordersRes.data ?? []).map((o) => ({
    ...o,
    subtotal_amount: o.subtotal,
    customer_id: o.customer_phone ?? null,
  }));
  const orderIds = orders.map((o) => o.id).slice(0, 200);
  const orderItemsRes =
    orderIds.length > 0
      ? await supabase
          .from("order_items")
          .select("id, order_id, menu_item_id, item_name_snapshot, quantity, unit_price_snapshot, line_total")
          .in("order_id", orderIds)
      : { data: [] };

  const orderItems = (orderItemsRes.data ?? []).map((i) => ({
    ...i,
    item_name: i.item_name_snapshot,
    unit_price: i.unit_price_snapshot,
    total_price: i.line_total,
  }));

  const payments = (payRes.data ?? []).map((p) => ({
    ...p,
    status: p.payment_status,
  }));
  const summary = computeSalesMetrics(orders, payments);

  return {
    summary,
    orders,
    orderItems,
    payments,
    outlets: outletsRes.data ?? [],
    customers: custRes.data ?? [],
    attendance: attRes.data ?? [],
    inventoryItems: invRes.data ?? [],
    wastageLogs: wasteRes.data ?? [],
    recipes: recRes.data ?? [],
    days,
  };
}
