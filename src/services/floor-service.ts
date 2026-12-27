import {
  deriveTableDisplayState,
  type FloorActivityRow,
  type FloorOrderRow,
  type FloorSectionItem,
  type FloorServiceRequestRow,
  type FloorTableCardData,
  type ServiceRequestStatusValue,
  type WaiterStaffMember,
} from "@/constants/floor";
import type { OrderStatus, ServiceRequestType } from "@/constants/ordering";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import type {
  FloorLayoutRecord,
  TableShapeValue,
  TableStatusValue,
} from "@/constants/tables";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireFloorStaffContext(requestedOutletId?: string) {
  const ctx = await requireAuthContext();
  if (!hasPermission(ctx.activeRole, "operations:tables", ctx.isPlatformAdmin)) {
    return { ctx, allowed: false as const, isManager: false, outlet: null };
  }

  const isManager =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );

  const outlet =
    (requestedOutletId
      ? ctx.outlets.find((o) => o.id === requestedOutletId)
      : null) ??
    ctx.activeOutlet ??
    ctx.outlets[0] ??
    null;

  return { ctx, allowed: true as const, isManager, outlet };
}

export async function getLiveFloorData(
  outletId: string,
  organisationId: string,
  outletName: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      sections: [] as FloorSectionItem[],
      tables: [] as FloorTableCardData[],
      requests: [] as FloorServiceRequestRow[],
      orders: [] as FloorOrderRow[],
      staff: [] as WaiterStaffMember[],
      activities: [] as FloorActivityRow[],
      layout: null as FloorLayoutRecord | null,
    };
  }

  const [
    sectionsRes,
    tablesRes,
    sessionsRes,
    assignmentsRes,
    requestsRes,
    ordersRes,
    membersRes,
    activitiesRes,
    layoutRes,
  ] = await Promise.all([
    supabase
      .from("dining_sections")
      .select("id, name, description, display_order, is_active")
      .eq("outlet_id", outletId)
      .order("display_order", { ascending: true }),
    supabase
      .from("restaurant_tables")
      .select("*")
      .eq("outlet_id", outletId)
      .eq("is_active", true)
      .order("table_number", { ascending: true }),
    supabase
      .from("table_sessions")
      .select("id, table_id, started_at")
      .eq("outlet_id", outletId)
      .eq("status", "active"),
    supabase
      .from("waiter_assignments")
      .select("table_id, waiter_profile_id")
      .eq("outlet_id", outletId)
      .eq("status", "active"),
    supabase
      .from("service_requests")
      .select("*")
      .eq("outlet_id", outletId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        table_id,
        status,
        total_amount,
        currency,
        customer_name,
        special_instructions,
        created_at,
        ready_at,
        served_at,
        items:order_items (
          id,
          item_name_snapshot,
          variant_name_snapshot,
          quantity,
          special_instructions,
          modifiers:order_item_modifiers (
            group_name_snapshot,
            option_name_snapshot
          ),
          kitchen_status:kitchen_item_status (
            status
          )
        )
      `
      )
      .eq("outlet_id", outletId)
      .in("status", ["received", "confirmed", "preparing", "ready", "served"])
      .order("created_at", { ascending: false }),
    supabase
      .from("memberships")
      .select(
        `
        user_id,
        role,
        profile:profiles ( id, full_name )
      `
      )
      .eq("organisation_id", organisationId)
      .eq("status", "active"),
    supabase
      .from("floor_activity_logs")
      .select("*")
      .eq("outlet_id", outletId)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("floor_layouts")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle(),
  ]);

  const sections = (sectionsRes.data as FloorSectionItem[] | null) ?? [];
  const sectionMap = new Map(sections.map((s) => [s.id, s.name]));

  const rawMembers =
    (membersRes.data as unknown as Array<{
      user_id: string;
      role: string;
      profile: { id: string; full_name: string | null } | null;
    }> | null) ?? [];

  const profileMap = new Map<string, string>();
  for (const m of rawMembers) {
    profileMap.set(
      m.user_id,
      m.profile?.full_name || "Staff Member"
    );
  }

  const rawTables =
    (tablesRes.data as Array<{
      id: string;
      section_id: string;
      table_number: string;
      capacity: number;
      shape: TableShapeValue;
      pos_x: number;
      pos_y: number;
      width: number;
      height: number;
      rotation: number;
      status: TableStatusValue;
    }> | null) ?? [];

  const tableNumberMap = new Map(rawTables.map((t) => [t.id, t.table_number]));

  const activeSessionByTable = new Map<
    string,
    { id: string; started_at: string }
  >();
  for (const s of (sessionsRes.data as Array<{
    id: string;
    table_id: string;
    started_at: string;
  }> | null) ?? []) {
    activeSessionByTable.set(s.table_id, s);
  }

  const waiterByTable = new Map<string, string>();
  for (const a of (assignmentsRes.data as Array<{
    table_id: string;
    waiter_profile_id: string;
  }> | null) ?? []) {
    waiterByTable.set(a.table_id, a.waiter_profile_id);
  }

  const rawRequests =
    (requestsRes.data as Array<{
      id: string;
      table_id: string;
      outlet_id: string;
      request_type: ServiceRequestType;
      status: ServiceRequestStatusValue;
      priority: "normal" | "high" | "urgent";
      notes: string | null;
      assigned_waiter_id: string | null;
      created_at: string;
      acknowledged_at: string | null;
      in_progress_at: string | null;
      completed_at: string | null;
      dismissed_at: string | null;
      dismiss_reason: string | null;
    }> | null) ?? [];

  const requests: FloorServiceRequestRow[] = rawRequests.map((r) => ({
    ...r,
    table_number: tableNumberMap.get(r.table_id) ?? "-",
    outlet_name: outletName,
    assigned_waiter_name: r.assigned_waiter_id
      ? profileMap.get(r.assigned_waiter_id) ?? "Staff"
      : null,
  }));

  const rawOrders =
    (ordersRes.data as unknown as Array<{
      id: string;
      order_number: string;
      table_id: string;
      status: OrderStatus;
      total_amount: number;
      currency: string;
      customer_name: string | null;
      special_instructions: string | null;
      created_at: string;
      ready_at: string | null;
      served_at: string | null;
      items: Array<{
        id: string;
        item_name_snapshot: string;
        variant_name_snapshot: string | null;
        quantity: number;
        special_instructions: string | null;
        modifiers: Array<{
          group_name_snapshot: string;
          option_name_snapshot: string;
        }>;
        kitchen_status:
          | Array<{ status: "pending" | "preparing" | "ready" }>
          | { status: "pending" | "preparing" | "ready" }
          | null;
      }>;
    }> | null) ?? [];

  const orders: FloorOrderRow[] = rawOrders.map((o) => ({
    id: o.id,
    order_number: o.order_number,
    table_id: o.table_id,
    table_number: tableNumberMap.get(o.table_id) ?? "-",
    status: o.status,
    total_amount: Number(o.total_amount),
    currency: o.currency,
    customer_name: o.customer_name,
    special_instructions: o.special_instructions,
    created_at: o.created_at,
    ready_at: o.ready_at,
    served_at: o.served_at,
    items: (o.items ?? []).map((it) => {
      const ks = Array.isArray(it.kitchen_status)
        ? it.kitchen_status[0]
        : it.kitchen_status;
      return {
        id: it.id,
        item_name: it.item_name_snapshot,
        variant_name: it.variant_name_snapshot,
        quantity: it.quantity,
        special_instructions: it.special_instructions,
        kitchen_status: ks?.status ?? "pending",
        modifiers: (it.modifiers ?? []).map((m) => ({
          group_name: m.group_name_snapshot,
          option_name: m.option_name_snapshot,
        })),
      };
    }),
  }));

  const tables: FloorTableCardData[] = rawTables.map((t) => {
    const session = activeSessionByTable.get(t.id);
    const waiterId = waiterByTable.get(t.id) ?? null;
    const tableOrders = orders.filter((o) => o.table_id === t.id);
    const activeReqs = requests.filter(
      (r) =>
        r.table_id === t.id &&
        (r.status === "pending" ||
          r.status === "acknowledged" ||
          r.status === "in_progress")
    );
    const hasBillReq = activeReqs.some((r) => r.request_type === "request_bill");
    const activeOrderTotal = tableOrders.reduce(
      (sum, o) => sum + Number(o.total_amount),
      0
    );

    return {
      id: t.id,
      section_id: t.section_id,
      section_name: sectionMap.get(t.section_id) ?? "Dining",
      table_number: t.table_number,
      capacity: t.capacity,
      shape: t.shape,
      pos_x: t.pos_x,
      pos_y: t.pos_y,
      width: t.width,
      height: t.height,
      rotation: t.rotation,
      raw_status: t.status,
      display_state: deriveTableDisplayState({
        rawStatus: t.status,
        hasActiveSession: Boolean(session),
        hasActiveOrder: tableOrders.length > 0,
        hasBillRequested: hasBillReq,
      }),
      active_session_id: session?.id ?? null,
      session_started_at: session?.started_at ?? null,
      assigned_waiter_id: waiterId,
      assigned_waiter_name: waiterId ? profileMap.get(waiterId) ?? "Staff" : null,
      latest_order_status: tableOrders[0]?.status ?? null,
      active_order_total: activeOrderTotal,
      currency: tableOrders[0]?.currency ?? "INR",
      pending_request_count: activeReqs.length,
      has_ready_order: tableOrders.some((o) => o.status === "ready"),
    };
  });

  // Compute genuine waiter workload from live data
  const staff: WaiterStaffMember[] = rawMembers
    .filter((m) =>
      ["waiter", "restaurant_manager", "restaurant_owner", "hotel_owner"].includes(
        m.role
      )
    )
    .map((m) => {
      const assignedCount = tables.filter(
        (t) => t.assigned_waiter_id === m.user_id
      ).length;
      const activeReqCount = requests.filter(
        (r) =>
          r.assigned_waiter_id === m.user_id &&
          (r.status === "pending" ||
            r.status === "acknowledged" ||
            r.status === "in_progress")
      ).length;
      const completedReqs = requests.filter(
        (r) =>
          r.assigned_waiter_id === m.user_id &&
          (r.status === "completed" || r.status === "resolved")
      );
      const durations = completedReqs
        .filter((r) => r.completed_at)
        .map(
          (r) =>
            (new Date(r.completed_at!).getTime() -
              new Date(r.created_at).getTime()) /
            60000
        )
        .filter((d) => d >= 0);

      const avgHandling =
        durations.length > 0
          ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
          : null;

      return {
        user_id: m.user_id,
        full_name: m.profile?.full_name || "Staff Member",
        role: m.role,
        assigned_table_count: assignedCount,
        active_request_count: activeReqCount,
        completed_request_count: completedReqs.length,
        avg_handling_minutes: avgHandling,
      };
    });

  const activities: FloorActivityRow[] = (
    (activitiesRes.data as Array<{
      id: string;
      table_id: string | null;
      actor_profile_id: string | null;
      activity_type: string;
      metadata: Record<string, unknown>;
      created_at: string;
    }> | null) ?? []
  ).map((a) => ({
    id: a.id,
    table_id: a.table_id,
    table_number: a.table_id ? tableNumberMap.get(a.table_id) ?? null : null,
    actor_name: a.actor_profile_id
      ? profileMap.get(a.actor_profile_id) ?? "Staff"
      : null,
    activity_type: a.activity_type,
    metadata: a.metadata ?? {},
    created_at: a.created_at,
  }));

  return {
    sections,
    tables,
    requests,
    orders,
    staff,
    activities,
    layout: (layoutRes.data as FloorLayoutRecord | null) ?? null,
  };
}

export async function getStaffTableDetailData(
  tableId: string,
  outletId: string,
  organisationId: string,
  outletName: string
) {
  const floor = await getLiveFloorData(outletId, organisationId, outletName);
  const table = floor.tables.find((t) => t.id === tableId) ?? null;
  if (!table) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const notesRes = supabase
    ? await supabase
        .from("table_service_notes")
        .select(
          "id, note, created_at, author:profiles ( full_name )"
        )
        .eq("table_id", tableId)
        .order("created_at", { ascending: false })
        .limit(20)
    : { data: [] };

  const notes = (
    (notesRes.data as unknown as Array<{
      id: string;
      note: string;
      created_at: string;
      author: { full_name: string | null } | null;
    }> | null) ?? []
  ).map((n) => ({
    id: n.id,
    note: n.note,
    created_at: n.created_at,
    author_name: n.author?.full_name || "Staff",
  }));

  return {
    table,
    orders: floor.orders.filter((o) => o.table_id === tableId),
    requests: floor.requests.filter((r) => r.table_id === tableId),
    activities: floor.activities.filter((a) => a.table_id === tableId),
    staff: floor.staff,
    notes,
  };
}
