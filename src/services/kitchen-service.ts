import type {
  KitchenHistoryRow,
  KitchenMenuItemOption,
  KitchenOrderCard,
  KitchenOrderItemRow,
  KitchenPreferencesRecord,
  KitchenStationRecord,
} from "@/constants/kitchen";
import type { OrderStatus } from "@/constants/ordering";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireKitchenOutletContext(requestedOutletId?: string) {
  const ctx = await requireAuthContext();
  if (!hasPermission(ctx.activeRole, "operations:kitchen", ctx.isPlatformAdmin)) {
    return { ctx, allowed: false as const, outlet: null };
  }

  const outlet =
    (requestedOutletId
      ? ctx.outlets.find((o) => o.id === requestedOutletId)
      : null) ??
    ctx.activeOutlet ??
    ctx.outlets[0] ??
    null;

  return { ctx, allowed: true as const, outlet };
}

export async function getKitchenBoardData(outletId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      orders: [] as KitchenOrderCard[],
      stations: [] as KitchenStationRecord[],
      preferences: null as KitchenPreferencesRecord | null,
    };
  }

  const [stationsRes, stationItemsRes, prefsRes, ordersRes] = await Promise.all([
    supabase
      .from("kitchen_stations")
      .select("*")
      .eq("outlet_id", outletId)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("kitchen_station_items")
      .select("menu_item_id, station_id")
      .eq("outlet_id", outletId),
    supabase
      .from("kitchen_preferences")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle(),
    supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        status,
        special_instructions,
        customer_name,
        created_at,
        accepted_at,
        prep_started_at,
        ready_at,
        is_delayed,
        delay_reason,
        target_prep_minutes,
        table:restaurant_tables (
          table_number,
          section:dining_sections ( name )
        ),
        items:order_items (
          id,
          menu_item_id,
          item_name_snapshot,
          variant_name_snapshot,
          quantity,
          special_instructions,
          modifiers:order_item_modifiers (
            group_name_snapshot,
            option_name_snapshot
          ),
          menu_item:menu_items (
            tags,
            allergen_info,
            prep_time_minutes
          ),
          kitchen_status:kitchen_item_status (
            status,
            station_id
          )
        )
      `
      )
      .eq("outlet_id", outletId)
      .in("status", ["received", "confirmed", "preparing", "ready"])
      .order("created_at", { ascending: true }),
  ]);

  const stations = (stationsRes.data as KitchenStationRecord[] | null) ?? [];
  const stationMap = new Map(stations.map((s) => [s.id, s.name]));
  const defaultStation = stations.find((s) => s.is_default) ?? stations[0] ?? null;

  const itemStationMap = new Map<string, string>();
  for (const row of (stationItemsRes.data as Array<{
    menu_item_id: string;
    station_id: string;
  }> | null) ?? []) {
    itemStationMap.set(row.menu_item_id, row.station_id);
  }

  let queryError: string | null = ordersRes.error?.message ?? null;
  let rawOrdersData = ordersRes.data;

  // Fallback query if an optional KDS column/join (e.g. from migration 0009) fails
  if (ordersRes.error) {
    console.error("KDS primary orders query failed:", ordersRes.error.message);
    const fallbackRes = await supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        status,
        special_instructions,
        customer_name,
        created_at,
        table:restaurant_tables (
          table_number,
          section:dining_sections ( name )
        ),
        items:order_items (
          id,
          menu_item_id,
          item_name_snapshot,
          variant_name_snapshot,
          quantity,
          special_instructions,
          modifiers:order_item_modifiers (
            group_name_snapshot,
            option_name_snapshot
          )
        )
      `
      )
      .eq("outlet_id", outletId)
      .in("status", ["received", "confirmed", "preparing", "ready"])
      .order("created_at", { ascending: true });

    if (!fallbackRes.error && fallbackRes.data) {
      rawOrdersData = fallbackRes.data as unknown as typeof ordersRes.data;
    } else if (fallbackRes.error) {
      queryError = fallbackRes.error.message;
    }
  }

  const rawOrders = (rawOrdersData as unknown as Array<{
    id: string;
    order_number: string;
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
    table: {
      table_number: string;
      section: { name: string } | null;
    } | null;
    items: Array<{
      id: string;
      menu_item_id: string;
      item_name_snapshot: string;
      variant_name_snapshot: string | null;
      quantity: number;
      special_instructions: string | null;
      modifiers: Array<{
        group_name_snapshot: string;
        option_name_snapshot: string;
      }>;
      menu_item: {
        tags: string[] | null;
        allergen_info: string | null;
        prep_time_minutes: number | null;
      } | null;
      kitchen_status: Array<{
        status: "pending" | "preparing" | "ready";
        station_id: string | null;
      }> | null;
    }>;
  }> | null) ?? [];

  const orders: KitchenOrderCard[] = rawOrders.map((o) => ({
    id: o.id,
    order_number: o.order_number,
    table_number: o.table?.table_number ?? "-",
    section_name: o.table?.section?.name ?? "Dining",
    status: o.status,
    special_instructions: o.special_instructions,
    customer_name: o.customer_name,
    created_at: o.created_at,
    accepted_at: o.accepted_at,
    prep_started_at: o.prep_started_at,
    ready_at: o.ready_at,
    is_delayed: Boolean(o.is_delayed),
    delay_reason: o.delay_reason ?? null,
    target_prep_minutes: o.target_prep_minutes ?? 15,
    items: (o.items ?? []).map((it): KitchenOrderItemRow => {
      const kStatus = Array.isArray(it.kitchen_status)
        ? it.kitchen_status[0]
        : it.kitchen_status;
      const resolvedStationId =
        kStatus?.station_id ??
        itemStationMap.get(it.menu_item_id) ??
        defaultStation?.id ??
        null;
      return {
        id: it.id,
        menu_item_id: it.menu_item_id,
        item_name: it.item_name_snapshot,
        variant_name: it.variant_name_snapshot,
        quantity: it.quantity,
        special_instructions: it.special_instructions,
        modifiers: (it.modifiers ?? []).map((m) => ({
          group_name: m.group_name_snapshot,
          option_name: m.option_name_snapshot,
        })),
        tags: it.menu_item?.tags ?? [],
        allergen_info: it.menu_item?.allergen_info ?? null,
        prep_time_minutes: it.menu_item?.prep_time_minutes ?? null,
        station_id: resolvedStationId,
        station_name: resolvedStationId
          ? stationMap.get(resolvedStationId) ?? defaultStation?.name ?? null
          : null,
        kitchen_status: kStatus?.status ?? "pending",
      };
    }),
  }));

  return {
    orders,
    stations,
    preferences: (prefsRes.data as KitchenPreferencesRecord | null) ?? null,
    queryError,
  };
}

export async function getKitchenStationConfigData(
  outletId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      stations: [] as KitchenStationRecord[],
      menuItems: [] as KitchenMenuItemOption[],
      preferences: null as KitchenPreferencesRecord | null,
    };
  }

  const [stationsRes, assignmentsRes, itemsRes, prefsRes] = await Promise.all([
    supabase
      .from("kitchen_stations")
      .select("*")
      .eq("outlet_id", outletId)
      .order("display_order", { ascending: true }),
    supabase
      .from("kitchen_station_items")
      .select("menu_item_id, station_id")
      .eq("outlet_id", outletId),
    supabase
      .from("menu_items")
      .select("id, name, category:menu_categories ( name )")
      .eq("organisation_id", organisationId)
      .order("name", { ascending: true }),
    supabase
      .from("kitchen_preferences")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle(),
  ]);

  const assignmentMap = new Map<string, string>();
  for (const row of (assignmentsRes.data as Array<{
    menu_item_id: string;
    station_id: string;
  }> | null) ?? []) {
    assignmentMap.set(row.menu_item_id, row.station_id);
  }

  const rawItems =
    (itemsRes.data as unknown as Array<{
      id: string;
      name: string;
      category: { name: string } | null;
    }> | null) ?? [];

  return {
    stations: (stationsRes.data as KitchenStationRecord[] | null) ?? [],
    menuItems: rawItems.map((i) => ({
      id: i.id,
      name: i.name,
      category_name: i.category?.name ?? "Uncategorised",
      assigned_station_id: assignmentMap.get(i.id) ?? null,
    })),
    preferences: (prefsRes.data as KitchenPreferencesRecord | null) ?? null,
  };
}

export async function getKitchenHistoryData(
  outletId: string,
  filters?: {
    query?: string;
    status?: string;
    dateFrom?: string;
    page?: number;
    pageSize?: number;
  }
) {
  const supabase = await createSupabaseServerClient();
  const page = Math.max(1, filters?.page ?? 1);
  const pageSize = Math.min(50, Math.max(10, filters?.pageSize ?? 20));

  if (!supabase) {
    return { rows: [] as KitchenHistoryRow[], total: 0 };
  }

  let query = supabase
    .from("orders")
    .select(
      `
      id,
      order_number,
      status,
      created_at,
      prep_started_at,
      ready_at,
      completed_at,
      cancelled_at,
      rejection_reason,
      total_amount,
      currency,
      table:restaurant_tables ( table_number ),
      items:order_items ( id )
    `,
      { count: "exact" }
    )
    .eq("outlet_id", outletId)
    .in("status", ["served", "completed", "cancelled"])
    .order("created_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters?.query?.trim()) {
    query = query.ilike("order_number", `%${filters.query.trim()}%`);
  }
  if (filters?.dateFrom) {
    query = query.gte("created_at", `${filters.dateFrom}T00:00:00.000Z`);
  }

  const from = (page - 1) * pageSize;
  const { data, count } = await query.range(from, from + pageSize - 1);

  const raw =
    (data as unknown as Array<{
      id: string;
      order_number: string;
      status: OrderStatus;
      created_at: string;
      prep_started_at: string | null;
      ready_at: string | null;
      completed_at: string | null;
      cancelled_at: string | null;
      rejection_reason: string | null;
      total_amount: number;
      currency: string;
      table: { table_number: string } | null;
      items: Array<{ id: string }>;
    }> | null) ?? [];

  return {
    rows: raw.map((r) => ({
      id: r.id,
      order_number: r.order_number,
      table_number: r.table?.table_number ?? "-",
      status: r.status,
      created_at: r.created_at,
      prep_started_at: r.prep_started_at,
      ready_at: r.ready_at,
      completed_at: r.completed_at,
      cancelled_at: r.cancelled_at,
      rejection_reason: r.rejection_reason,
      item_count: r.items?.length ?? 0,
      total_amount: Number(r.total_amount),
      currency: r.currency,
    })),
    total: count ?? 0,
  };
}
