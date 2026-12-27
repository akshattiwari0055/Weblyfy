"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { OWNER_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import {
  liteBookingCreateSchema,
  liteBookingRulesSchema,
  liteFulfilmentSettingsSchema,
  liteStorefrontCheckoutSchema,
  type LiteBookingCreateInput,
  type LiteStorefrontCheckoutInput,
} from "@/lib/validations/lite-ordering";
import {
  createRazorpayOrder,
  getRazorpayPublicKeyId,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/services/razorpay-service";

async function getClientIp(): Promise<string> {
  try {
    const hdrs = await headers();
    const fwd = hdrs.get("x-forwarded-for");
    if (fwd) return fwd.split(",")[0].trim();
    return hdrs.get("x-real-ip") ?? "anon";
  } catch {
    return "anon";
  }
}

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

export async function getOnlinePaymentConfigAction() {
  const configured = isRazorpayConfigured();
  return {
    configured,
    keyId: configured ? getRazorpayPublicKeyId() : null,
  };
}

export async function placeLiteStorefrontOrderAction(
  input: LiteStorefrontCheckoutInput
) {
  const ip = await getClientIp();
  const rl = checkRateLimit(`lite_order:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return {
      success: false as const,
      error: "Too many order requests. Please wait a moment and try again.",
    };
  }

  const parsed = liteStorefrontCheckoutSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid checkout details.",
    };
  }

  if (parsed.data.paymentMethod === "online" && !isRazorpayConfigured()) {
    return {
      success: false as const,
      error:
        "Online payment is unavailable right now because the payment gateway is not configured.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { success: false as const, error: "Database is not configured." };
  }

  const deliveryPayload =
    parsed.data.fulfilmentType === "delivery" && parsed.data.deliveryAddress
      ? {
          address: parsed.data.deliveryAddress.address ?? "",
          landmark: parsed.data.deliveryAddress.landmark ?? "",
          city: parsed.data.deliveryAddress.city ?? "",
          postal_code: parsed.data.deliveryAddress.postalCode ?? "",
          instructions: parsed.data.deliveryAddress.instructions ?? "",
        }
      : null;

  const { data, error } = await supabase.rpc("place_lite_storefront_order", {
    p_business_slug: parsed.data.businessSlug,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_fulfilment_type: parsed.data.fulfilmentType,
    p_payment_method: parsed.data.paymentMethod,
    p_customer_name: parsed.data.customerName?.trim() || "Walk-in Customer",
    p_customer_phone: parsed.data.customerPhone?.trim() || null,
    p_customer_email: parsed.data.customerEmail || null,
    p_special_instructions: parsed.data.specialInstructions || null,
    p_delivery_address: deliveryPayload,
    p_items: parsed.data.items,
    p_wants_packing: Boolean(parsed.data.wantsPacking),
  });

  if (error || !data) {
    return {
      success: false as const,
      error: error?.message ?? "Unable to place order.",
    };
  }

  const result = data as {
    order_id: string;
    order_token: string;
    order_number: string;
    total_amount: number;
    currency: string;
    payment_method: string;
    payment_status: string;
    duplicate?: boolean;
  };

  if (parsed.data.paymentMethod === "online" && result.payment_status !== "paid") {
    try {
      const amountPaise = Math.round(Number(result.total_amount) * 100);
      const rzpOrder = await createRazorpayOrder({
        amountPaise,
        currency: result.currency || "INR",
        receipt: result.order_number,
      });

      await supabase
        .from("orders")
        .update({ razorpay_order_id: rzpOrder.id })
        .eq("id", result.order_id);

      return {
        success: true as const,
        orderToken: result.order_token,
        orderNumber: result.order_number,
        totalAmount: result.total_amount,
        currency: result.currency,
        requiresOnlinePayment: true,
        razorpayOrderId: rzpOrder.id,
        razorpayKeyId: getRazorpayPublicKeyId(),
        amountPaise: rzpOrder.amount,
      };
    } catch (e) {
      return {
        success: false as const,
        error:
          e instanceof Error
            ? e.message
            : "Unable to initialize online payment gateway.",
      };
    }
  }

  return {
    success: true as const,
    orderToken: result.order_token,
    orderNumber: result.order_number,
    totalAmount: result.total_amount,
    currency: result.currency,
    requiresOnlinePayment: false,
    duplicate: Boolean(result.duplicate),
  };
}

export async function verifyLiteRazorpayPaymentAction(params: {
  orderToken: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const valid = verifyRazorpayPaymentSignature({
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySignature: params.razorpaySignature,
  });

  if (!valid) {
    return { success: false, error: "Invalid payment signature verification." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured." };

  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      razorpay_payment_id: params.razorpayPaymentId,
    })
    .eq("order_token", params.orderToken)
    .eq("razorpay_order_id", params.razorpayOrderId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function getLiteAvailableSlotsAction(params: {
  businessSlug: string;
  bookingDate: string;
  serviceItemId?: string | null;
}) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { available: false, reason: "Service unavailable", slots: [] };
  }

  const { data, error } = await supabase.rpc("get_lite_available_slots", {
    p_business_slug: params.businessSlug,
    p_booking_date: params.bookingDate,
    p_service_item_id: params.serviceItemId || null,
  });

  if (error || !data) {
    return {
      available: false,
      reason: error?.message ?? "Could not fetch slots",
      slots: [],
    };
  }

  return data as {
    available: boolean;
    reason?: string;
    slots: Array<{
      start_time: string;
      end_time: string;
      remaining_capacity: number;
    }>;
  };
}

export async function createLiteBookingAction(input: LiteBookingCreateInput) {
  const ip = await getClientIp();
  const rl = checkRateLimit(`lite_booking:${ip}`, 12, 60_000);
  if (!rl.allowed) {
    return {
      success: false as const,
      error: "Too many booking attempts. Please wait a moment.",
    };
  }

  const parsed = liteBookingCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid booking details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { success: false as const, error: "Database not configured." };
  }

  const { data, error } = await supabase.rpc("create_lite_booking", {
    p_business_slug: parsed.data.businessSlug,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_service_item_id: parsed.data.serviceItemId,
    p_booking_date: parsed.data.bookingDate,
    p_slot_start_time: parsed.data.slotStartTime,
    p_customer_name: parsed.data.customerName?.trim() || "Walk-in Customer",
    p_customer_phone: parsed.data.customerPhone?.trim() || null,
    p_customer_email: parsed.data.customerEmail || null,
    p_notes: parsed.data.notes || null,
  });

  if (error || !data) {
    return {
      success: false as const,
      error: error?.message ?? "Unable to create booking.",
    };
  }

  const res = data as {
    booking_token: string;
    booking_number: string;
    status: string;
    duplicate?: boolean;
  };

  return {
    success: true as const,
    bookingToken: res.booking_token,
    bookingNumber: res.booking_number,
    status: res.status,
    duplicate: Boolean(res.duplicate),
  };
}

export async function cancelLiteBookingAction(
  bookingToken: string,
  reason?: string
) {
  const ip = await getClientIp();
  const rl = checkRateLimit(`lite_cancel:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return { success: false, error: "Too many requests. Please wait." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured." };

  const { error } = await supabase.rpc("cancel_lite_booking_by_token", {
    p_booking_token: bookingToken,
    p_reason: reason || null,
  });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath(`/b`);
  return { success: true };
}

export async function transitionLiteOrderStatusAction(
  orderId: string,
  targetStatus: string,
  notes?: string
) {
  try {
    await requireOrgOwner();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("transition_lite_order_status", {
    p_order_id: orderId,
    p_target_status: targetStatus,
    p_notes: notes || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/lite/orders");
  revalidatePath("/dashboard/lite");
  return { success: true };
}

export async function markLiteOrderPaidAction(orderId: string) {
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
    .update({ payment_status: "paid" })
    .eq("id", orderId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/lite/orders");
  return { success: true };
}

export async function transitionLiteBookingStatusAction(
  bookingId: string,
  targetStatus: string,
  notes?: string
) {
  try {
    await requireOrgOwner();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("transition_lite_booking_status", {
    p_booking_id: bookingId,
    p_target_status: targetStatus,
    p_notes: notes || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/lite/bookings");
  return { success: true };
}

export async function saveLiteFulfilmentSettingsAction(raw: unknown) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const parsed = liteFulfilmentSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const cities = (parsed.data.service_area_cities ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const postalCodes = (parsed.data.service_area_postal_codes ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const { error } = await supabase.from("business_page_settings").upsert(
    {
      organisation_id: org.id,
      pickup_enabled: parsed.data.pickup_enabled,
      delivery_enabled: parsed.data.delivery_enabled,
      dine_in_enabled: parsed.data.dine_in_enabled,
      pickup_instructions: parsed.data.pickup_instructions || null,
      estimated_prep_minutes: parsed.data.estimated_prep_minutes,
      delivery_fee: parsed.data.delivery_fee,
      packing_charge: parsed.data.packing_charge ?? 0,
      free_delivery_above: parsed.data.free_delivery_above,
      service_area_cities: cities,
      service_area_postal_codes: postalCodes,
      tax_percentage: parsed.data.tax_percentage,
      pay_at_shop_enabled: parsed.data.pay_at_shop_enabled,
      cod_enabled: parsed.data.cod_enabled,
      online_payment_enabled: parsed.data.online_payment_enabled,
    },
    { onConflict: "organisation_id" }
  );

  if (error) return { error: error.message };

  revalidatePath("/dashboard/lite/orders");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}

export async function saveLiteBookingRulesAction(raw: unknown) {
  let org;
  try {
    org = (await requireOrgOwner()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const parsed = liteBookingRulesSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid booking rules." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const [rulesRes, settingsRes] = await Promise.all([
    supabase.from("booking_availability_rules").upsert(
      {
        organisation_id: org.id,
        working_days: parsed.data.working_days,
        open_time: parsed.data.open_time,
        close_time: parsed.data.close_time,
        break_start: parsed.data.break_start || null,
        break_end: parsed.data.break_end || null,
        slot_duration_minutes: parsed.data.slot_duration_minutes,
        max_bookings_per_slot: parsed.data.max_bookings_per_slot,
        advance_booking_days: parsed.data.advance_booking_days,
        min_notice_minutes: parsed.data.min_notice_minutes,
        buffer_minutes: parsed.data.buffer_minutes,
      },
      { onConflict: "organisation_id" }
    ),
    supabase.from("business_page_settings").upsert(
      {
        organisation_id: org.id,
        booking_auto_confirm: parsed.data.booking_auto_confirm,
        booking_cancellation_hours: parsed.data.booking_cancellation_hours,
      },
      { onConflict: "organisation_id" }
    ),
  ]);

  if (rulesRes.error) return { error: rulesRes.error.message };
  if (settingsRes.error) return { error: settingsRes.error.message };

  revalidatePath("/dashboard/lite/bookings");
  revalidatePath(`/b/${org.slug}`);
  return { success: true };
}
