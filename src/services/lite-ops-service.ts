import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getLiteDashboardOpsData(
  organisationId: string,
  userId: string,
  outletId?: string | null,
  includeBookings = false
) {
  const supabase = await createSupabaseServerClient();
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayStart = `${todayIso}T00:00:00.000Z`;

  if (!supabase) {
    return {
      settings: null,
      hours: [],
      orders: [],
      bookings: [],
      unreadNotifications: 0,
      productCount: 0,
      qrCount: 0,
      todayIso,
      todayStart,
    };
  }

  const [settingsRes, hoursRes, ordersRes, bookingsRes, notifRes, prodRes, qrRes] =
    await Promise.all([
      supabase
        .from("business_page_settings")
        .select("*")
        .eq("organisation_id", organisationId)
        .maybeSingle(),
      outletId
        ? supabase
            .from("outlet_business_hours")
            .select("day_of_week, is_open, slots")
            .eq("outlet_id", outletId)
            .order("day_of_week")
        : Promise.resolve({ data: [] }),
      supabase
        .from("orders")
        .select(
          `id, order_number, order_token, fulfilment_type, lite_status, status,
           customer_name, customer_phone, payment_method, payment_status,
           total_amount, special_instructions, created_at,
           order_items (id, item_name_snapshot, variant_name_snapshot, quantity, line_total)`
        )
        .eq("organisation_id", organisationId)
        .order("created_at", { ascending: false })
        .limit(30),
      includeBookings
        ? supabase
            .from("lite_bookings")
            .select("*")
            .eq("organisation_id", organisationId)
            .order("booking_date", { ascending: true })
            .order("slot_start_time", { ascending: true })
            .limit(40)
        : Promise.resolve({ data: [] }),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false),
      supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("organisation_id", organisationId),
      supabase
        .from("business_qr_tokens")
        .select("id", { count: "exact", head: true })
        .eq("organisation_id", organisationId)
        .eq("is_active", true),
    ]);

  return {
    settings: settingsRes.data,
    hours: hoursRes.data ?? [],
    orders: ordersRes.data ?? [],
    bookings: bookingsRes.data ?? [],
    unreadNotifications: notifRes.count ?? 0,
    productCount: prodRes.count ?? 0,
    qrCount: qrRes.count ?? 0,
    todayIso,
    todayStart,
  };
}

export async function getLiteOrderDetailForOwner(
  organisationId: string,
  orderId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [orderRes, historyRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        `*, order_items (
          id, item_name_snapshot, variant_name_snapshot, unit_price_snapshot,
          modifiers_unit_total, quantity, line_total, special_instructions,
          order_item_modifiers (option_name_snapshot, price_snapshot)
        )`
      )
      .eq("id", orderId)
      .eq("organisation_id", organisationId)
      .maybeSingle(),
    supabase
      .from("order_status_history")
      .select("*")
      .eq("order_id", orderId)
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: true }),
  ]);

  if (!orderRes.data) return null;
  return {
    order: orderRes.data,
    timeline: historyRes.data ?? [],
  };
}

export async function getLiteBookingDetailForOwner(
  organisationId: string,
  bookingId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [bkRes, historyRes] = await Promise.all([
    supabase
      .from("lite_bookings")
      .select("*")
      .eq("id", bookingId)
      .eq("organisation_id", organisationId)
      .maybeSingle(),
    supabase
      .from("booking_status_history")
      .select("*")
      .eq("booking_id", bookingId)
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: true }),
  ]);

  if (!bkRes.data) return null;
  return {
    booking: bkRes.data,
    timeline: historyRes.data ?? [],
  };
}

export async function getLiteHolidayExceptions(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("booking_slot_exceptions")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("exception_date", { ascending: true });
  return data ?? [];
}

export interface LiteCustomerSummary {
  key: string;
  name: string;
  phone: string;
  email: string | null;
  completedOrders: number;
  totalBookings: number;
  totalSpent: number;
  lastActivity: string;
}

export async function getLiteHistoryAndCustomers(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { orders: [], bookings: [], customers: [] as LiteCustomerSummary[] };
  }

  const [ordersRes, bookingsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, order_number, fulfilment_type, lite_status, customer_name, customer_phone, customer_email, total_amount, payment_status, created_at"
      )
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(150),
    supabase
      .from("lite_bookings")
      .select(
        "id, booking_number, service_name_snapshot, service_price_snapshot, booking_date, slot_start_time, status, customer_name, customer_phone, customer_email, created_at"
      )
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(150),
  ]);

  const orders = ordersRes.data ?? [];
  const bookings = bookingsRes.data ?? [];

  const map = new Map<string, LiteCustomerSummary>();

  for (const o of orders) {
    const phone = (o.customer_phone ?? "").trim();
    const name = (o.customer_name ?? "Customer").trim();
    if (!phone && !name) continue;
    const key = phone || name.toLowerCase();
    const existing = map.get(key) ?? {
      key,
      name,
      phone,
      email: o.customer_email ?? null,
      completedOrders: 0,
      totalBookings: 0,
      totalSpent: 0,
      lastActivity: o.created_at,
    };
    if (o.lite_status === "completed") {
      existing.completedOrders += 1;
      existing.totalSpent += Number(o.total_amount ?? 0);
    }
    if (o.created_at > existing.lastActivity) {
      existing.lastActivity = o.created_at;
    }
    map.set(key, existing);
  }

  for (const b of bookings) {
    const phone = (b.customer_phone ?? "").trim();
    const name = (b.customer_name ?? "Customer").trim();
    if (!phone && !name) continue;
    const key = phone || name.toLowerCase();
    const existing = map.get(key) ?? {
      key,
      name,
      phone,
      email: b.customer_email ?? null,
      completedOrders: 0,
      totalBookings: 0,
      totalSpent: 0,
      lastActivity: b.created_at,
    };
    existing.totalBookings += 1;
    if (b.created_at > existing.lastActivity) {
      existing.lastActivity = b.created_at;
    }
    map.set(key, existing);
  }

  const customers = Array.from(map.values()).sort((a, b) =>
    b.lastActivity.localeCompare(a.lastActivity)
  );

  return { orders, bookings, customers };
}

export async function getLiteUserNotifications(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);

  return data ?? [];
}

export async function getLiteAiInsightsData(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  const empty = {
    todaySales: 0,
    todayOrdersCount: 0,
    monthSales: 0,
    monthOrdersCount: 0,
    avgOrderValue: 0,
    avgRating: null as number | null,
    totalFeedbackCount: 0,
    topDishes: [] as Array<{ name: string; quantity: number; revenue: number }>,
    dislikedFeedback: [] as Array<{
      id: string;
      orderNumber: string;
      rating: number;
      comment: string | null;
      items: string[];
      submittedAt: string;
    }>,
    slowDishes: [] as Array<{ name: string; price: number; quantitySold: number }>,
    recommendations: ["Start receiving orders to unlock live AI sales & dish insights."],
  };
  if (!supabase) return empty;

  const now = new Date();
  const todayStart = `${now.toISOString().slice(0, 10)}T00:00:00.000Z`;
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [ordersRes, feedbackRes, itemsRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        `id, total_amount, lite_status, status, created_at,
         order_items (item_name_snapshot, quantity, line_total)`
      )
      .eq("organisation_id", organisationId)
      .gte("created_at", monthAgo)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("customer_feedback")
      .select(
        `id, overall_rating, comment, submitted_at,
         orders (order_number, order_items (item_name_snapshot))`
      )
      .eq("organisation_id", organisationId)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(50),
    supabase
      .from("menu_items")
      .select("name, base_price, is_available")
      .eq("organisation_id", organisationId)
      .eq("is_available", true)
      .limit(100),
  ]);

  const validOrders = (ordersRes.data ?? []).filter(
    (o) =>
      o.lite_status !== "rejected" &&
      o.lite_status !== "cancelled" &&
      o.status !== "cancelled"
  );

  let todaySales = 0;
  let todayOrdersCount = 0;
  let monthSales = 0;
  const dishMap = new Map<string, { name: string; quantity: number; revenue: number }>();

  for (const o of validOrders) {
    const amt = Number(o.total_amount ?? 0);
    monthSales += amt;
    if (String(o.created_at ?? "") >= todayStart) {
      todaySales += amt;
      todayOrdersCount += 1;
    }
    const items = (o.order_items as Array<{
      item_name_snapshot?: string;
      quantity?: number;
      line_total?: number;
    }>) ?? [];
    for (const it of items) {
      const name = String(it.item_name_snapshot ?? "Item");
      const qty = Number(it.quantity ?? 1);
      const rev = Number(it.line_total ?? 0);
      const curr = dishMap.get(name) ?? { name, quantity: 0, revenue: 0 };
      curr.quantity += qty;
      curr.revenue += rev;
      dishMap.set(name, curr);
    }
  }

  const monthOrdersCount = validOrders.length;
  const avgOrderValue = monthOrdersCount > 0 ? monthSales / monthOrdersCount : 0;

  const topDishes = Array.from(dishMap.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 8);

  const feedbackRows = feedbackRes.data ?? [];
  const totalFeedbackCount = feedbackRows.length;
  const avgRating =
    totalFeedbackCount > 0
      ? feedbackRows.reduce((acc, f) => acc + Number(f.overall_rating ?? 0), 0) /
        totalFeedbackCount
      : null;

  const dislikedFeedback = feedbackRows
    .filter((f) => Number(f.overall_rating ?? 5) <= 3)
    .slice(0, 8)
    .map((f) => {
      const ord = f.orders as {
        order_number?: string;
        order_items?: Array<{ item_name_snapshot?: string }>;
      } | null;
      return {
        id: String(f.id),
        orderNumber: String(ord?.order_number ?? "Order"),
        rating: Number(f.overall_rating ?? 0),
        comment: f.comment ? String(f.comment) : null,
        items: (ord?.order_items ?? [])
          .map((i) => String(i.item_name_snapshot ?? ""))
          .filter(Boolean),
        submittedAt: String(f.submitted_at ?? ""),
      };
    });

  const slowDishes = (itemsRes.data ?? [])
    .map((m) => ({
      name: String(m.name),
      price: Number(m.base_price ?? 0),
      quantitySold: dishMap.get(String(m.name))?.quantity ?? 0,
    }))
    .sort((a, b) => a.quantitySold - b.quantitySold)
    .slice(0, 5);

  const recommendations: string[] = [];
  if (topDishes[0]) {
    recommendations.push(
      `Your #1 best-seller is "${topDishes[0].name}" (${topDishes[0].quantity} sold). Feature it at the top of your storefront to boost conversions.`
    );
  }
  if (dislikedFeedback.length > 0) {
    recommendations.push(
      `${dislikedFeedback.length} recent order(s) received 1–3★ ratings. Review the comments below and check quality/packaging for those items.`
    );
  } else if (totalFeedbackCount > 0) {
    recommendations.push(
      `Great job! Average customer rating is ${avgRating?.toFixed(1)}★ with zero negative reviews.`
    );
  }
  if (slowDishes.some((d) => d.quantitySold === 0)) {
    const zeroNames = slowDishes
      .filter((d) => d.quantitySold === 0)
      .slice(0, 2)
      .map((d) => d.name)
      .join(", ");
    recommendations.push(
      `Items with 0 orders in 30 days (${zeroNames}) — consider running a combo offer or refreshing their photos/prices.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      "Keep sharing your QR code on counters and packaging to grow daily orders and unlock deeper dish trends."
    );
  }

  return {
    todaySales,
    todayOrdersCount,
    monthSales,
    monthOrdersCount,
    avgOrderValue,
    avgRating,
    totalFeedbackCount,
    topDishes,
    dislikedFeedback,
    slowDishes,
    recommendations,
  };
}
