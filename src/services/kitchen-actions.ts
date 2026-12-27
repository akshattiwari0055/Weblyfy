"use server";

import { revalidatePath } from "next/cache";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  assignStationItemSchema,
  flagOrderDelaySchema,
  kitchenPreferencesSchema,
  kitchenStationSchema,
  setKitchenItemStatusSchema,
  transitionKitchenOrderSchema,
} from "@/lib/validations/kitchen";

async function verifyKitchenStaffAccess() {
  const ctx = await requireAuthContext();
  if (!hasPermission(ctx.activeRole, "operations:kitchen", ctx.isPlatformAdmin)) {
    throw new Error("You do not have kitchen permission.");
  }
  return ctx;
}

async function verifyOutletManagerAccess(outletId: string) {
  const ctx = await requireAuthContext();
  const outlet = ctx.outlets.find((o) => o.id === outletId);
  if (!outlet) {
    throw new Error("Outlet not found in your active organisation.");
  }
  const canManage =
    ctx.isPlatformAdmin ||
    (ctx.activeMembership &&
      MANAGEMENT_ROLES.includes(ctx.activeMembership.role));
  if (!canManage) {
    throw new Error("Only managers or owners can configure kitchen settings.");
  }
  return { ctx, outlet };
}

export async function transitionKitchenOrderAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = transitionKitchenOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }

  try {
    await verifyKitchenStaffAccess();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("transition_kitchen_order", {
    p_order_id: parsed.data.orderId,
    p_target_status: parsed.data.targetStatus,
    p_notes: parsed.data.notes ?? null,
    p_allow_partial: parsed.data.allowPartial ?? false,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/kitchen");
  revalidatePath("/kitchen/history");
  return { success: true };
}

export async function setKitchenItemStatusAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = setKitchenItemStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item update." };
  }

  try {
    await verifyKitchenStaffAccess();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("set_kitchen_item_status", {
    p_order_item_id: parsed.data.orderItemId,
    p_status: parsed.data.status,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/kitchen");
  return { success: true };
}

export async function flagOrderDelayAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = flagOrderDelaySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid delay flag." };
  }

  let ctx;
  try {
    ctx = await verifyKitchenStaffAccess();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const allowedOutletIds = ctx.outlets.map((o) => o.id);
  const { error } = await supabase
    .from("orders")
    .update({
      is_delayed: parsed.data.isDelayed,
      delay_reason: parsed.data.isDelayed
        ? parsed.data.delayReason || "Kitchen delay flagged"
        : null,
    })
    .eq("id", parsed.data.orderId)
    .in("outlet_id", allowedOutletIds);

  if (error) return { error: error.message };

  revalidatePath("/kitchen");
  return { success: true };
}

export async function createKitchenStationAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = kitchenStationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid station data." };
  }

  let outlet;
  try {
    const res = await verifyOutletManagerAccess(parsed.data.outletId);
    outlet = res.outlet;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  if (parsed.data.isDefault) {
    await supabase
      .from("kitchen_stations")
      .update({ is_default: false })
      .eq("outlet_id", outlet.id);
  }

  const { error } = await supabase.from("kitchen_stations").insert({
    organisation_id: outlet.organisation_id,
    outlet_id: outlet.id,
    name: parsed.data.name,
    station_type: parsed.data.stationType,
    is_default: parsed.data.isDefault,
  });

  if (error) return { error: error.message };

  revalidatePath("/kitchen");
  revalidatePath("/kitchen/stations");
  return { success: true };
}

export async function deleteKitchenStationAction(
  stationId: string,
  outletId: string
): Promise<{ success?: boolean; error?: string }> {
  try {
    await verifyOutletManagerAccess(outletId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("kitchen_stations")
    .delete()
    .eq("id", stationId)
    .eq("outlet_id", outletId);

  if (error) return { error: error.message };

  revalidatePath("/kitchen");
  revalidatePath("/kitchen/stations");
  return { success: true };
}

export async function assignMenuItemStationAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = assignStationItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid assignment." };
  }

  try {
    await verifyOutletManagerAccess(parsed.data.outletId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  if (!parsed.data.stationId) {
    const { error } = await supabase
      .from("kitchen_station_items")
      .delete()
      .eq("outlet_id", parsed.data.outletId)
      .eq("menu_item_id", parsed.data.menuItemId);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("kitchen_station_items").upsert(
      {
        outlet_id: parsed.data.outletId,
        menu_item_id: parsed.data.menuItemId,
        station_id: parsed.data.stationId,
      },
      { onConflict: "outlet_id,menu_item_id" }
    );
    if (error) return { error: error.message };
  }

  revalidatePath("/kitchen");
  revalidatePath("/kitchen/stations");
  return { success: true };
}

export async function saveKitchenPreferencesAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = kitchenPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid preferences." };
  }

  try {
    await verifyOutletManagerAccess(parsed.data.outletId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("kitchen_preferences").upsert(
    {
      outlet_id: parsed.data.outletId,
      default_prep_target_minutes: parsed.data.defaultPrepTargetMinutes,
      urgent_threshold_minutes: parsed.data.urgentThresholdMinutes,
      sound_enabled: parsed.data.soundEnabled,
      sound_volume: parsed.data.soundVolume,
      play_ready_sound: parsed.data.playReadySound,
    },
    { onConflict: "outlet_id" }
  );

  if (error) return { error: error.message };

  revalidatePath("/kitchen");
  revalidatePath("/kitchen/stations");
  return { success: true };
}
