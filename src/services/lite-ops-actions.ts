"use server";

import { revalidatePath } from "next/cache";
import { getLiteEnabledModules, type InteractionMode } from "@/constants/lite";
import { OWNER_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function requireOrgOwner() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation || !ctx.activeMembership) {
    throw new Error("No active business selected.");
  }
  const allowed =
    ctx.isPlatformAdmin || OWNER_ROLES.includes(ctx.activeMembership.role);
  if (!allowed) {
    throw new Error("Only business owners or managers can perform this action.");
  }
  return { ctx, org: ctx.activeOrganisation };
}

export async function toggleLiteAvailabilityAction(params: {
  accepting_orders?: boolean;
  accepting_bookings?: boolean;
  temporarily_unavailable?: boolean;
  pause_reopen_at?: string | null;
}) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const patch: Record<string, unknown> = {
    organisation_id: org.id,
  };
  if (params.accepting_orders !== undefined) {
    patch.accepting_orders = params.accepting_orders;
  }
  if (params.accepting_bookings !== undefined) {
    patch.accepting_bookings = params.accepting_bookings;
  }
  if (params.temporarily_unavailable !== undefined) {
    patch.temporarily_unavailable = params.temporarily_unavailable;
  }
  if (params.pause_reopen_at !== undefined) {
    patch.pause_reopen_at = params.pause_reopen_at || null;
  }

  const { error } = await supabase
    .from("business_page_settings")
    .upsert(patch, { onConflict: "organisation_id" });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/lite");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

export async function updateOrderInternalNotesAction(
  orderId: string,
  internalNotes: string
) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("orders")
    .update({ internal_notes: internalNotes.trim() || null })
    .eq("id", orderId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };

  revalidatePath(`/dashboard/lite/orders/${orderId}`);
  return { success: true };
}

export async function rescheduleLiteBookingAction(params: {
  bookingId: string;
  newDate: string;
  newSlotStart: string;
  notes?: string;
}) {
  try {
    await requireOrgOwner();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("reschedule_lite_booking", {
    p_booking_id: params.bookingId,
    p_new_date: params.newDate,
    p_new_slot_start: params.newSlotStart,
    p_notes: params.notes || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/lite/bookings");
  revalidatePath(`/dashboard/lite/bookings/${params.bookingId}`);
  return { success: true };
}

export async function saveLiteHolidayExceptionAction(params: {
  exceptionDate: string;
  reason?: string;
}) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.exceptionDate)) {
    return { error: "Invalid date format." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("booking_slot_exceptions").upsert(
    {
      organisation_id: org.id,
      exception_date: params.exceptionDate,
      is_closed: true,
      reason: params.reason?.trim() || "Closed / Holiday",
    },
    { onConflict: "organisation_id,exception_date" }
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite/bookings");
  return { success: true };
}

export async function deleteLiteHolidayExceptionAction(exceptionId: string) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("booking_slot_exceptions")
    .delete()
    .eq("id", exceptionId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite/bookings");
  return { success: true };
}

export async function markLiteNotificationReadAction(notificationId: string) {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", ctx.userId);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite/notifications");
  revalidatePath("/dashboard/lite");
  return { success: true };
}

export async function markAllLiteNotificationsReadAction() {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite/notifications");
  revalidatePath("/dashboard/lite");
  return { success: true };
}

export async function saveLiteBusinessInfoAction(params: {
  name: string;
  interaction_mode?: InteractionMode;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  website?: string;
  whatsapp_enabled?: boolean;
  whatsapp_number?: string;
  instagram_url?: string;
  facebook_url?: string;
}) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  if (!params.name || params.name.trim().length < 2) {
    return { error: "Business name must be at least 2 characters." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const orgUpdate: Record<string, unknown> = {
    name: params.name.trim(),
    description: params.description?.trim() || null,
    phone: params.phone?.trim() || null,
    email: params.email?.trim() || null,
    full_address: params.address?.trim() || null,
    city: params.city?.trim() || null,
    postal_code: params.postal_code?.trim() || null,
    website: params.website?.trim() || null,
  };

  if (params.interaction_mode) {
    orgUpdate.interaction_mode = params.interaction_mode;
    orgUpdate.enabled_modules = getLiteEnabledModules(params.interaction_mode);
  }

  const [orgRes, settingsRes, brandRes] = await Promise.all([
    supabase
      .from("organisations")
      .update(orgUpdate)
      .eq("id", org.id),
    supabase.from("business_page_settings").upsert(
      {
        organisation_id: org.id,
        whatsapp_enabled: Boolean(params.whatsapp_enabled),
        whatsapp_number: params.whatsapp_number?.trim() || null,
      },
      { onConflict: "organisation_id" }
    ),
    supabase.from("organisation_branding").upsert(
      {
        organisation_id: org.id,
        instagram_url: params.instagram_url?.trim() || null,
        facebook_url: params.facebook_url?.trim() || null,
      },
      { onConflict: "organisation_id" }
    ),
  ]);

  if (orgRes.error) return { error: orgRes.error.message };
  if (settingsRes.error) return { error: settingsRes.error.message };
  if (brandRes.error) return { error: brandRes.error.message };

  revalidatePath("/dashboard/lite");
  revalidatePath("/dashboard/lite/settings");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

export async function saveLiteNotificationPrefsAction(prefs: {
  new_order: boolean;
  new_booking: boolean;
  cancellations: boolean;
  payments: boolean;
  sound: boolean;
}) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("business_page_settings").upsert(
    {
      organisation_id: org.id,
      notification_preferences: prefs,
    },
    { onConflict: "organisation_id" }
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite/settings");
  return { success: true };
}

export async function dismissLiteChecklistAction() {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("business_page_settings")
    .upsert(
      { organisation_id: org.id, setup_checklist_dismissed: true },
      { onConflict: "organisation_id" }
    );

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite");
  return { success: true };
}

export async function upgradeLiteToProAction(planId?: string) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase.rpc("upgrade_lite_to_pro", {
    p_organisation_id: org.id,
    p_plan_id: planId || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/lite");
  revalidatePath("/dashboard/upgrade");
  revalidatePath(`/b/${org.slug}`);
  return { success: true, data };
}
