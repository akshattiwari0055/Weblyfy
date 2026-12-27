"use server";

import { revalidatePath } from "next/cache";
import { OWNER_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  platformBillingSettingsSchema,
  startCheckoutSchema,
  subscriptionCouponSchema,
  subscriptionPlanSchema,
} from "@/lib/validations/subscriptions";
import {
  createRazorpayOrder,
  getRazorpayPublicKeyId,
  isRazorpayConfigured,
} from "@/services/razorpay-service";

async function requireOrgOwner() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation || !ctx.activeMembership) {
    throw new Error("No active organisation selected.");
  }
  const isOwner =
    ctx.isPlatformAdmin || OWNER_ROLES.includes(ctx.activeMembership.role);
  if (!isOwner) {
    throw new Error("Only organisation owners can manage SaaS subscriptions.");
  }
  return { ctx, org: ctx.activeOrganisation };
}

async function requirePlatformAdmin() {
  const ctx = await requireAuthContext();
  if (!ctx.isPlatformAdmin) {
    throw new Error("Platform Super Admin access required.");
  }
  return ctx;
}

export async function startTrialAction(
  planId: string
): Promise<{ success?: boolean; error?: string }> {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("start_organisation_trial", {
    p_organisation_id: org.id,
    p_plan_id: planId,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/subscription");
  revalidatePath("/dashboard/subscription/plans");
  return { success: true };
}

export async function createSubscriptionCheckoutAction(input: unknown): Promise<{
  success?: boolean;
  invoiceId?: string;
  invoiceNumber?: string;
  totalAmount?: number;
  gatewayConfigured: boolean;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  error?: string;
}> {
  const parsed = startCheckoutSchema.safeParse(input);
  if (!parsed.success) {
    return {
      gatewayConfigured: isRazorpayConfigured(),
      error: parsed.error.issues[0]?.message ?? "Invalid checkout request.",
    };
  }

  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return {
      gatewayConfigured: isRazorpayConfigured(),
      error: e instanceof Error ? e.message : "Unauthorized",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      gatewayConfigured: isRazorpayConfigured(),
      error: "Database not configured.",
    };
  }

  const { data, error } = await supabase.rpc(
    "create_subscription_checkout_invoice",
    {
      p_organisation_id: org.id,
      p_plan_id: parsed.data.planId,
      p_billing_interval: parsed.data.billingInterval,
      p_coupon_code: parsed.data.couponCode || null,
    }
  );

  if (error || !data) {
    return {
      gatewayConfigured: isRazorpayConfigured(),
      error: error?.message ?? "Unable to create subscription checkout.",
    };
  }

  const res = data as {
    subscription_id: string;
    invoice_id: string;
    invoice_number: string;
    total_amount: number;
    currency: string;
  };

  if (!isRazorpayConfigured()) {
    revalidatePath("/dashboard/subscription");
    revalidatePath("/dashboard/subscription/invoices");
    return {
      success: true,
      invoiceId: res.invoice_id,
      invoiceNumber: res.invoice_number,
      totalAmount: res.total_amount,
      gatewayConfigured: false,
    };
  }

  try {
    const rzpOrder = await createRazorpayOrder({
      amountPaise: Math.round(res.total_amount * 100),
      currency: res.currency || "INR",
      receipt: res.invoice_number,
    });
    return {
      success: true,
      invoiceId: res.invoice_id,
      invoiceNumber: res.invoice_number,
      totalAmount: res.total_amount,
      gatewayConfigured: true,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: getRazorpayPublicKeyId() ?? undefined,
    };
  } catch (e) {
    return {
      gatewayConfigured: true,
      invoiceId: res.invoice_id,
      error: e instanceof Error ? e.message : "Razorpay initiation failed.",
    };
  }
}

export async function cancelSubscriptionAtPeriodEndAction(
  subscriptionId: string,
  reason?: string
): Promise<{ success?: boolean; error?: string }> {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("organisation_subscriptions")
    .update({
      cancel_at_period_end: true,
      cancellation_reason: reason?.trim() || "Cancelled by owner",
    })
    .eq("id", subscriptionId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/subscription");
  return { success: true };
}

export async function saveSubscriptionPlanAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = subscriptionPlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid plan." };
  }

  try {
    await requirePlatformAdmin();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const payload = {
    name: parsed.data.name,
    slug: parsed.data.slug.toLowerCase(),
    description: parsed.data.description || null,
    monthly_price: parsed.data.monthlyPrice,
    annual_price: parsed.data.annualPrice,
    trial_days: parsed.data.trialDays,
    feature_entitlements: {
      qr_ordering: true,
      kds: parsed.data.kdsEnabled,
      loyalty: parsed.data.loyaltyEnabled,
      marketing: parsed.data.marketingEnabled,
      multi_outlet: parsed.data.multiOutletEnabled,
    },
    usage_limits: {
      max_outlets: parsed.data.maxOutlets,
      max_staff: parsed.data.maxStaff,
    },
    is_featured: parsed.data.isFeatured,
    status: parsed.data.status,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("subscription_plans")
      .update(payload)
      .eq("id", parsed.data.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("subscription_plans").insert(payload);
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/plans");
  revalidatePath("/pricing");
  return { success: true };
}

export async function adminExtendTrialAction(
  subscriptionId: string,
  extraDays: number
): Promise<{ success?: boolean; error?: string }> {
  let admin;
  try {
    admin = await requirePlatformAdmin();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: sub } = await supabase
    .from("organisation_subscriptions")
    .select("id, trial_end, subscription_status")
    .eq("id", subscriptionId)
    .maybeSingle();

  if (!sub) return { error: "Subscription not found." };

  const baseDate = sub.trial_end ? new Date(sub.trial_end) : new Date();
  baseDate.setDate(baseDate.getDate() + extraDays);

  const { error } = await supabase
    .from("organisation_subscriptions")
    .update({
      trial_end: baseDate.toISOString(),
      current_period_end: baseDate.toISOString(),
      subscription_status: "trialing",
    })
    .eq("id", subscriptionId);

  if (error) return { error: error.message };

  await supabase.from("subscription_events").insert({
    subscription_id: subscriptionId,
    actor_id: admin.userId,
    event_type: "trial_extended",
    previous_status: sub.subscription_status,
    new_status: "trialing",
    metadata: { extra_days: extraDays },
  });

  revalidatePath("/admin/trials");
  revalidatePath("/admin/subscriptions");
  return { success: true };
}

export async function createSubscriptionCouponAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = subscriptionCouponSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid coupon." };
  }

  try {
    await requirePlatformAdmin();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("subscription_coupons").insert({
    code: parsed.data.code.toUpperCase(),
    discount_type: parsed.data.discountType,
    discount_value: parsed.data.discountValue,
    usage_limit: parsed.data.usageLimit ?? null,
  });

  if (error) return { error: error.message };
  revalidatePath("/admin/coupons");
  return { success: true };
}

export async function savePlatformBillingSettingsAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = platformBillingSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }

  try {
    await requirePlatformAdmin();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: existing } = await supabase
    .from("platform_billing_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("platform_billing_settings")
      .update({
        legal_entity_name: parsed.data.legalEntityName,
        gstin: parsed.data.gstin || null,
        billing_address: parsed.data.billingAddress || null,
        billing_state: parsed.data.billingState || null,
        invoice_prefix: parsed.data.invoicePrefix,
        tax_percentage: parsed.data.taxPercentage,
        grace_period_days: parsed.data.gracePeriodDays,
      })
      .eq("id", existing.id);
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/billing-settings");
  return { success: true };
}
