"use server";

import { revalidatePath } from "next/cache";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getUserNotifications(limit = 50) {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { notifications: [], preferences: null };

  const [notifRes, prefRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", ctx.userId)
      .maybeSingle(),
  ]);

  return {
    notifications: notifRes.data ?? [],
    preferences: prefRes.data ?? null,
  };
}

export async function markNotificationReadAction(notificationId: string) {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", ctx.userId);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/notifications");
  revalidatePath("/staff/notifications");
  return { success: true };
}

export async function markAllNotificationsReadAction() {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/notifications");
  revalidatePath("/staff/notifications");
  return { success: true };
}

export async function saveNotificationPreferencesAction(input: {
  emailOrders: boolean;
  emailInventoryAlerts: boolean;
  emailBillingAlerts: boolean;
  emailAiInsights: boolean;
  inAppRealtime: boolean;
}) {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("notification_preferences").upsert(
    {
      user_id: ctx.userId,
      email_orders: input.emailOrders,
      email_inventory_alerts: input.emailInventoryAlerts,
      email_billing_alerts: input.emailBillingAlerts,
      email_ai_insights: input.emailAiInsights,
      in_app_realtime: input.inAppRealtime,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard/notifications/settings");
  return { success: true };
}
