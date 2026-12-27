"use server";

import { revalidatePath } from "next/cache";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  addTableNoteSchema,
  assignWaiterSchema,
  markOrderServedSchema,
  transitionServiceRequestSchema,
  transitionTableLifecycleSchema,
} from "@/lib/validations/floor";

async function requireFloorPermission() {
  const ctx = await requireAuthContext();
  if (!hasPermission(ctx.activeRole, "operations:tables", ctx.isPlatformAdmin)) {
    throw new Error("You do not have floor & waiter permissions.");
  }
  return ctx;
}

export async function transitionServiceRequestAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = transitionServiceRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  try {
    await requireFloorPermission();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("claim_or_transition_service_request", {
    p_request_id: parsed.data.requestId,
    p_target_status: parsed.data.targetStatus,
    p_assign_waiter_id: parsed.data.assignWaiterId ?? null,
    p_note: parsed.data.note ?? null,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/floor");
  revalidatePath("/staff/requests");
  revalidatePath("/dashboard/floor");
  return { success: true };
}

export async function assignWaiterToTableAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = assignWaiterSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid assignment." };
  }

  let ctx;
  try {
    ctx = await requireFloorPermission();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const isManager =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );
  if (!isManager) {
    return { error: "Only managers or owners can assign waiters to tables." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("assign_waiter_to_table", {
    p_table_id: parsed.data.tableId,
    p_waiter_profile_id: parsed.data.waiterProfileId,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/floor");
  revalidatePath(`/staff/tables/${parsed.data.tableId}`);
  revalidatePath("/dashboard/floor");
  return { success: true };
}

export async function markOrderServedAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = markOrderServedSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid order." };
  }

  try {
    await requireFloorPermission();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("mark_order_served_by_waiter", {
    p_order_id: parsed.data.orderId,
    p_allow_override: parsed.data.allowOverride ?? false,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/floor");
  revalidatePath("/staff/orders");
  revalidatePath("/kitchen");
  return { success: true };
}

export async function transitionTableLifecycleAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = transitionTableLifecycleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid status." };
  }

  try {
    await requireFloorPermission();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("transition_table_lifecycle", {
    p_table_id: parsed.data.tableId,
    p_target_status: parsed.data.targetStatus,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/floor");
  revalidatePath(`/staff/tables/${parsed.data.tableId}`);
  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/floor");
  return { success: true };
}

export async function addTableServiceNoteAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = addTableNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid note." };
  }

  let ctx;
  try {
    ctx = await requireFloorPermission();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const outlet = ctx.outlets.find((o) => o.id === parsed.data.outletId);
  if (!outlet) return { error: "Outlet not found in your organisation." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("table_service_notes").insert({
    outlet_id: outlet.id,
    table_id: parsed.data.tableId,
    author_profile_id: ctx.userId,
    note: parsed.data.note,
  });

  if (error) return { error: error.message };

  revalidatePath(`/staff/tables/${parsed.data.tableId}`);
  return { success: true };
}

export async function requestManagerAssistanceAction(
  tableId: string,
  outletId: string,
  reason: string
): Promise<{ success?: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requireFloorPermission();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const outlet = ctx.outlets.find((o) => o.id === outletId);
  if (!outlet) return { error: "Outlet not found." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("service_requests").insert({
    organisation_id: outlet.organisation_id,
    outlet_id: outlet.id,
    table_id: tableId,
    request_type: "assistance",
    priority: "urgent",
    notes: `Manager assistance requested by staff: ${reason.trim() || "Urgent floor support"}`,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/floor");
  revalidatePath("/staff/requests");
  revalidatePath(`/staff/tables/${tableId}`);
  return { success: true };
}
