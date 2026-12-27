"use server";

import { revalidatePath } from "next/cache";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  automationSchema,
  campaignSchema,
  customerSchema,
  loyaltyProgramSchema,
  publicFeedbackSchema,
  rewardSchema,
  segmentSchema,
  whatsappConfigSchema,
} from "@/lib/validations/engagement";

async function requireEngManager() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation || !ctx.activeMembership) {
    throw new Error("No active organisation.");
  }
  const isManager =
    ctx.isPlatformAdmin ||
    MANAGEMENT_ROLES.includes(ctx.activeMembership.role);
  if (!isManager) {
    throw new Error("Only managers or owners can perform this action.");
  }
  return { ctx, org: ctx.activeOrganisation };
}

export async function createCustomerAction(
  input: unknown
): Promise<{ success?: boolean; id?: string; error?: string }> {
  const parsed = customerSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid customer data." };
  }

  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const cleanEmail = parsed.data.email?.trim().toLowerCase() || null;
  const cleanPhone = parsed.data.phone?.trim() || null;

  const { data, error } = await supabase
    .from("customers")
    .insert({
      organisation_id: org.id,
      full_name: parsed.data.fullName,
      email: cleanEmail,
      phone: cleanPhone,
      birthday: parsed.data.birthday || null,
      preferred_language: parsed.data.preferredLanguage,
      marketing_consent: parsed.data.marketingConsent,
      consent_updated_at: new Date().toISOString(),
      preferred_outlet_id: parsed.data.preferredOutletId ?? null,
      notes: parsed.data.notes || null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Could not create customer." };
  }

  revalidatePath("/dashboard/customers");
  return { success: true, id: data.id };
}

export async function createSegmentAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = segmentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid segment." };
  }

  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("customer_segments").insert({
    organisation_id: org.id,
    name: parsed.data.name,
    description: parsed.data.description || null,
    rule_definition: {
      min_orders: parsed.data.minOrders,
      min_spend: parsed.data.minSpend,
      inactive_days: parsed.data.inactiveDays,
      marketing_consent_only: parsed.data.marketingConsentOnly,
    },
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/customers/segments");
  return { success: true };
}

export async function saveLoyaltyProgramAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = loyaltyProgramSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid program." };
  }

  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: existing } = await supabase
    .from("loyalty_programs")
    .select("id")
    .eq("organisation_id", org.id)
    .limit(1)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("loyalty_programs")
      .update({
        name: parsed.data.name,
        points_per_100: parsed.data.pointsPer100,
        min_eligible_order_amount: parsed.data.minEligibleOrderAmount,
        point_value_currency: parsed.data.pointValueCurrency,
        min_redemption_points: parsed.data.minRedemptionPoints,
        max_redemption_percentage: parsed.data.maxRedemptionPercentage,
      })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  } else {
    const { data: prog, error } = await supabase
      .from("loyalty_programs")
      .insert({
        organisation_id: org.id,
        name: parsed.data.name,
        points_per_100: parsed.data.pointsPer100,
        min_eligible_order_amount: parsed.data.minEligibleOrderAmount,
        point_value_currency: parsed.data.pointValueCurrency,
        min_redemption_points: parsed.data.minRedemptionPoints,
        max_redemption_percentage: parsed.data.maxRedemptionPercentage,
      })
      .select("id")
      .single();

    if (error || !prog) return { error: error?.message ?? "Failed." };

    await supabase.from("loyalty_tiers").insert([
      { program_id: prog.id, name: "Bronze", threshold_spend: 0, multiplier: 1.0, sort_order: 1 },
      { program_id: prog.id, name: "Silver", threshold_spend: 2500, multiplier: 1.25, sort_order: 2 },
      { program_id: prog.id, name: "Gold", threshold_spend: 7500, multiplier: 1.5, sort_order: 3 },
      { program_id: prog.id, name: "Platinum", threshold_spend: 15000, multiplier: 2.0, sort_order: 4 },
    ]);
  }

  revalidatePath("/dashboard/loyalty");
  revalidatePath("/dashboard/loyalty/programs");
  return { success: true };
}

export async function createRewardAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = rewardSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid reward." };
  }

  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("rewards").insert({
    organisation_id: org.id,
    outlet_id: parsed.data.outletId ?? null,
    name: parsed.data.name,
    description: parsed.data.description || null,
    points_cost: parsed.data.pointsCost,
    reward_type: parsed.data.rewardType,
    reward_value: parsed.data.rewardValue,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/loyalty/rewards");
  return { success: true };
}

export async function redeemRewardAction(
  customerId: string,
  rewardId: string,
  idempotencyKey: string
): Promise<{ success?: boolean; code?: string; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase.rpc("redeem_loyalty_reward", {
    p_customer_id: customerId,
    p_reward_id: rewardId,
    p_idempotency_key: idempotencyKey,
  });

  if (error || !data) {
    return { error: error?.message ?? "Reward redemption failed." };
  }

  const res = data as { redemption_code?: string; code_hint?: string };
  revalidatePath("/customer");
  revalidatePath("/customer/rewards");
  revalidatePath("/customer/loyalty");
  return {
    success: true,
    code: res.redemption_code ?? res.code_hint,
  };
}

export async function createFeedbackInviteAction(
  outletId: string,
  customerId?: string | null
): Promise<{ success?: boolean; token?: string; error?: string }> {
  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase
    .from("customer_feedback")
    .insert({
      organisation_id: org.id,
      outlet_id: outletId,
      customer_id: customerId ?? null,
    })
    .select("public_token")
    .single();

  if (error || !data) return { error: error?.message ?? "Failed." };
  revalidatePath("/dashboard/feedback");
  return { success: true, token: data.public_token };
}

export async function submitPublicFeedbackAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = publicFeedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid feedback." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("submit_public_feedback", {
    p_token: parsed.data.token,
    p_rating: parsed.data.rating,
    p_food_rating: parsed.data.foodRating ?? null,
    p_service_rating: parsed.data.serviceRating ?? null,
    p_ambience_rating: parsed.data.ambienceRating ?? null,
    p_value_rating: parsed.data.valueRating ?? null,
    p_written_review: parsed.data.writtenReview ?? null,
    p_private_comment: parsed.data.privateComment ?? null,
    p_is_anonymous: parsed.data.isAnonymous,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/feedback");
  return { success: true };
}

export async function moderateFeedbackAction(
  feedbackId: string,
  moderationStatus: "published" | "hidden"
): Promise<{ success?: boolean; error?: string }> {
  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("customer_feedback")
    .update({ moderation_status: moderationStatus })
    .eq("id", feedbackId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/feedback");
  revalidatePath(`/dashboard/feedback/${feedbackId}`);
  return { success: true };
}

export async function createCampaignAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = campaignSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid campaign." };
  }

  let ctx, org;
  try {
    const res = await requireEngManager();
    ctx = res.ctx;
    org = res.org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("marketing_campaigns").insert({
    organisation_id: org.id,
    name: parsed.data.name,
    campaign_type: parsed.data.campaignType,
    channel: parsed.data.channel,
    segment_id: parsed.data.segmentId ?? null,
    subject: parsed.data.subject || null,
    content: parsed.data.content,
    scheduled_at: parsed.data.scheduledAt || null,
    status: parsed.data.scheduledAt ? "scheduled" : "draft",
    created_by: ctx.userId,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/marketing");
  revalidatePath("/dashboard/marketing/campaigns");
  return { success: true };
}

export async function saveWhatsAppConfigAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = whatsappConfigSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid WhatsApp config." };

  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const hasSecret = Boolean(process.env.WHATSAPP_ACCESS_TOKEN);
  const { error } = await supabase.from("whatsapp_config").upsert(
    {
      organisation_id: org.id,
      phone_number_id: parsed.data.phoneNumberId || null,
      business_account_id: parsed.data.businessAccountId || null,
      is_configured: Boolean(
        hasSecret && parsed.data.phoneNumberId && parsed.data.businessAccountId
      ),
    },
    { onConflict: "organisation_id" }
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard/marketing");
  return { success: true };
}

export async function createAutomationAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = automationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid automation." };
  }

  let org;
  try {
    org = (await requireEngManager()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("customer_automations").insert({
    organisation_id: org.id,
    name: parsed.data.name,
    trigger_type: parsed.data.triggerType,
    channel: parsed.data.channel,
    delay_hours: parsed.data.delayHours,
    status: "active",
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/marketing/automations");
  return { success: true };
}

export async function updateCustomerConsentAction(
  customerId: string,
  marketingConsent: boolean
): Promise<{ success?: boolean; error?: string }> {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("customers")
    .update({
      marketing_consent: marketingConsent,
      consent_updated_at: new Date().toISOString(),
    })
    .eq("id", customerId)
    .eq("profile_id", ctx.userId);

  if (error) return { error: error.message };
  revalidatePath("/customer/profile");
  return { success: true };
}
