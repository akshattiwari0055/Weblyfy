"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { formatMoney } from "@/constants/ordering";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  buildInvoiceBillEmailBody,
  sendInvoiceBillEmail,
} from "@/services/notification-service";
import {
  billingSettingsSchema,
  cashMovementSchema,
  cashRegisterCloseSchema,
  cashRegisterOpenSchema,
  discountRuleSchema,
  issueInvoiceSchema,
  posOrderSchema,
  recordPaymentSchema,
  refundRequestSchema,
} from "@/lib/validations/billing";
import {
  createRazorpayOrder,
  getRazorpayPublicKeyId,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/services/razorpay-service";

async function requirePosStaff() {
  const ctx = await requireAuthContext();
  if (!hasPermission(ctx.activeRole, "operations:pos", ctx.isPlatformAdmin)) {
    throw new Error("You do not have POS & billing permissions.");
  }
  return ctx;
}

async function requireBillingManager() {
  const ctx = await requirePosStaff();
  const isManager =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );
  if (!isManager) {
    throw new Error("Only managers or owners can perform this financial action.");
  }
  return ctx;
}

export async function createPosOrderAction(input: unknown): Promise<{
  success?: boolean;
  orderId?: string;
  orderNumber?: string;
  error?: string;
}> {
  const parsed = posOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid POS order." };
  }

  try {
    await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase.rpc("create_pos_order", {
    p_outlet_id: parsed.data.outletId,
    p_order_type: parsed.data.orderType,
    p_table_id: parsed.data.tableId ?? null,
    p_customer_name: parsed.data.customerName || null,
    p_customer_phone: parsed.data.customerPhone || null,
    p_special_instructions: parsed.data.specialInstructions || null,
    p_items: parsed.data.items,
    p_idempotency_key: parsed.data.idempotencyKey,
  });

  if (error || !data) {
    return { error: error?.message ?? "Could not create POS order." };
  }

  const res = data as { order_id: string; order_number: string };
  revalidatePath("/pos");
  revalidatePath("/pos/orders");
  revalidatePath("/kitchen");
  return {
    success: true,
    orderId: res.order_id,
    orderNumber: res.order_number,
  };
}

export async function holdPosCartAction(params: {
  outletId: string;
  tableId?: string | null;
  orderType: string;
  label: string;
  cartPayload: unknown;
}): Promise<{ success?: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const outlet = ctx.outlets.find((o) => o.id === params.outletId);
  if (!outlet) return { error: "Invalid outlet." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("pos_held_carts").insert({
    organisation_id: outlet.organisation_id,
    outlet_id: outlet.id,
    table_id: params.tableId ?? null,
    order_type: params.orderType,
    label: params.label.trim() || "Held Order",
    cart_payload: params.cartPayload,
    created_by: ctx.userId,
  });

  if (error) return { error: error.message };
  revalidatePath("/pos");
  return { success: true };
}

export async function deleteHeldCartAction(
  heldId: string
): Promise<{ success?: boolean; error?: string }> {
  try {
    await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("pos_held_carts")
    .delete()
    .eq("id", heldId);
  if (error) return { error: error.message };
  revalidatePath("/pos");
  return { success: true };
}

export async function issueOrderInvoiceAction(input: unknown): Promise<{
  success?: boolean;
  invoiceId?: string;
  invoiceNumber?: string;
  publicToken?: string;
  error?: string;
}> {
  const parsed = issueInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid invoice input." };
  }

  try {
    await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase.rpc("issue_order_invoice", {
    p_order_id: parsed.data.orderId,
    p_discount_rule_id: parsed.data.discountRuleId ?? null,
    p_coupon_code: parsed.data.couponCode || null,
  });

  if (error || !data) {
    return { error: error?.message ?? "Could not issue invoice." };
  }

  const res = data as {
    invoice_id: string;
    invoice_number: string;
    public_token: string;
  };
  revalidatePath("/pos");
  revalidatePath("/pos/orders");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/billing/invoices");
  return {
    success: true,
    invoiceId: res.invoice_id,
    invoiceNumber: res.invoice_number,
    publicToken: res.public_token,
  };
}

export async function recordInvoicePaymentAction(input: unknown): Promise<{
  success?: boolean;
  amountDue?: number;
  invoiceStatus?: string;
  error?: string;
}> {
  const parsed = recordPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid payment." };
  }

  try {
    await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase.rpc("record_invoice_payment", {
    p_invoice_id: parsed.data.invoiceId,
    p_payment_method: parsed.data.paymentMethod,
    p_amount: parsed.data.amount,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_provider: "manual",
    p_provider_order_id: null,
    p_provider_payment_id: null,
    p_split_label: parsed.data.splitLabel || null,
  });

  if (error || !data) {
    return { error: error?.message ?? "Payment recording failed." };
  }

  const res = data as { amount_due: number; invoice_status: string };
  revalidatePath("/pos");
  revalidatePath("/pos/orders");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/billing/invoices");
  revalidatePath("/dashboard/billing/payments");
  revalidatePath("/dashboard/billing/cash-register");
  return {
    success: true,
    amountDue: res.amount_due,
    invoiceStatus: res.invoice_status,
  };
}

export async function initiateRazorpayPaymentAction(
  invoiceId: string,
  amount: number
): Promise<{
  configured: boolean;
  razorpayOrderId?: string;
  keyId?: string;
  amountPaise?: number;
  currency?: string;
  error?: string;
}> {
  if (!isRazorpayConfigured()) {
    return {
      configured: false,
      error:
        "Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured. Set them in .env.local / Vercel for test or live gateway payments.",
    };
  }

  try {
    await requirePosStaff();
  } catch (e) {
    return {
      configured: true,
      error: e instanceof Error ? e.message : "Unauthorized",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { configured: true, error: "Database not configured." };
  }

  const { data: inv } = await supabase
    .from("invoices")
    .select("id, invoice_number, amount_due, currency")
    .eq("id", invoiceId)
    .maybeSingle();

  if (!inv) return { configured: true, error: "Invoice not found." };
  if (amount <= 0 || amount > Number(inv.amount_due)) {
    return { configured: true, error: "Invalid payment amount." };
  }

  const amountPaise = Math.round(amount * 100);
  try {
    const order = await createRazorpayOrder({
      amountPaise,
      currency: inv.currency || "INR",
      receipt: inv.invoice_number,
    });
    return {
      configured: true,
      razorpayOrderId: order.id,
      keyId: getRazorpayPublicKeyId() ?? undefined,
      amountPaise: order.amount,
      currency: order.currency,
    };
  } catch (e) {
    return {
      configured: true,
      error: e instanceof Error ? e.message : "Gateway initiation failed.",
    };
  }
}

export async function verifyAndRecordRazorpayPaymentAction(params: {
  invoiceId: string;
  amount: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ success?: boolean; error?: string }> {
  const valid = verifyRazorpayPaymentSignature({
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySignature: params.razorpaySignature,
  });

  if (!valid) {
    return { error: "Razorpay signature verification failed." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("record_invoice_payment", {
    p_invoice_id: params.invoiceId,
    p_payment_method: "gateway",
    p_amount: params.amount,
    p_idempotency_key: `rzp-${params.razorpayPaymentId}`,
    p_provider: "razorpay",
    p_provider_order_id: params.razorpayOrderId,
    p_provider_payment_id: params.razorpayPaymentId,
    p_split_label: "Razorpay",
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing");
  revalidatePath(`/dashboard/billing/invoices/${params.invoiceId}`);
  return { success: true };
}

export async function createDiscountRuleAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = discountRuleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid discount." };
  }

  let ctx;
  try {
    ctx = await requireBillingManager();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("discount_rules").insert({
    organisation_id: ctx.activeOrganisation!.id,
    outlet_id: parsed.data.outletId ?? null,
    name: parsed.data.name,
    coupon_code: parsed.data.couponCode?.toUpperCase() || null,
    discount_type: parsed.data.discountType,
    scope: parsed.data.scope,
    discount_value: parsed.data.discountValue,
    minimum_order_amount: parsed.data.minimumOrderAmount,
    maximum_discount: parsed.data.maximumDiscount ?? null,
    usage_limit: parsed.data.usageLimit ?? null,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/discounts");
  return { success: true };
}

export async function toggleDiscountStatusAction(
  discountId: string,
  nextStatus: "active" | "inactive"
): Promise<{ success?: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requireBillingManager();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("discount_rules")
    .update({ status: nextStatus })
    .eq("id", discountId)
    .eq("organisation_id", ctx.activeOrganisation!.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/discounts");
  return { success: true };
}

export async function requestRefundAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = refundRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid refund." };
  }

  let ctx;
  try {
    ctx = await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: pay } = await supabase
    .from("payments")
    .select("id, organisation_id, outlet_id, amount, payment_status")
    .eq("id", parsed.data.paymentId)
    .eq("invoice_id", parsed.data.invoiceId)
    .maybeSingle();

  if (!pay || pay.payment_status !== "completed") {
    return { error: "Only completed payments can be refunded." };
  }
  if (parsed.data.amount > Number(pay.amount)) {
    return { error: "Refund amount exceeds original payment." };
  }

  const { error } = await supabase.from("refunds").insert({
    organisation_id: pay.organisation_id,
    outlet_id: pay.outlet_id,
    payment_id: pay.id,
    invoice_id: parsed.data.invoiceId,
    amount: parsed.data.amount,
    reason: parsed.data.reason,
    refund_status: "requested",
    requested_by: ctx.userId,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/refunds");
  return { success: true };
}

export async function reviewRefundAction(
  refundId: string,
  decision: "completed" | "rejected"
): Promise<{ success?: boolean; error?: string }> {
  let ctx;
  try {
    ctx = await requireBillingManager();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("refunds")
    .update({
      refund_status: decision,
      approved_by: ctx.userId,
      completed_at: decision === "completed" ? new Date().toISOString() : null,
    })
    .eq("id", refundId)
    .eq("organisation_id", ctx.activeOrganisation!.id)
    .eq("refund_status", "requested");

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/refunds");
  revalidatePath("/dashboard/billing");
  return { success: true };
}

export async function openCashRegisterAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = cashRegisterOpenSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid balance." };
  }

  let ctx;
  try {
    ctx = await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const outlet = ctx.outlets.find((o) => o.id === parsed.data.outletId);
  if (!outlet) return { error: "Outlet not found." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("cash_register_sessions").insert({
    organisation_id: outlet.organisation_id,
    outlet_id: outlet.id,
    opened_by: ctx.userId,
    opening_balance: parsed.data.openingBalance,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/cash-register");
  return { success: true };
}

export async function recordCashMovementAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = cashMovementSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid movement." };
  }

  let ctx;
  try {
    ctx = await requireBillingManager();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("cash_register_movements").insert({
    register_session_id: parsed.data.registerSessionId,
    movement_type: parsed.data.movementType,
    amount: parsed.data.amount,
    reason: parsed.data.reason,
    created_by: ctx.userId,
  });

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/cash-register");
  return { success: true };
}

export async function closeCashRegisterAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = cashRegisterCloseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid closing balance." };
  }

  let ctx;
  try {
    ctx = await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: session } = await supabase
    .from("cash_register_sessions")
    .select("*")
    .eq("id", parsed.data.registerSessionId)
    .eq("status", "open")
    .maybeSingle();

  if (!session) return { error: "Open register session not found." };

  const { data: movs } = await supabase
    .from("cash_register_movements")
    .select("movement_type, amount")
    .eq("register_session_id", session.id);

  let expected = Number(session.opening_balance);
  for (const m of (movs as Array<{ movement_type: string; amount: number }> | null) ?? []) {
    if (m.movement_type === "cash_sale" || m.movement_type === "cash_in") {
      expected += Number(m.amount);
    } else {
      expected -= Number(m.amount);
    }
  }

  const diff = Number((parsed.data.closingBalance - expected).toFixed(2));

  const { error } = await supabase
    .from("cash_register_sessions")
    .update({
      closed_by: ctx.userId,
      closing_balance: parsed.data.closingBalance,
      expected_balance: expected,
      difference: diff,
      status: "closed",
      closed_at: new Date().toISOString(),
    })
    .eq("id", session.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/cash-register");
  return { success: true };
}

export async function saveBillingSettingsAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = billingSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid settings." };
  }

  let ctx;
  try {
    ctx = await requireBillingManager();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const outlet = ctx.outlets.find((o) => o.id === parsed.data.outletId);
  if (!outlet) return { error: "Outlet not found." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.from("outlet_settings").upsert(
    {
      outlet_id: outlet.id,
      tax_label: parsed.data.taxLabel,
      tax_percentage: parsed.data.taxPercentage,
      tax_inclusive: parsed.data.taxInclusive,
      gst_mode: parsed.data.gstMode,
      gstin: parsed.data.gstin || null,
      legal_billing_name: parsed.data.legalBillingName || null,
      billing_state: parsed.data.billingState || null,
      billing_address: parsed.data.billingAddress || null,
      invoice_prefix: parsed.data.invoicePrefix,
      service_charge_enabled: parsed.data.serviceChargeEnabled,
      service_charge_percentage: parsed.data.serviceChargePercentage,
    },
    { onConflict: "outlet_id" }
  );

  if (error) return { error: error.message };
  revalidatePath("/dashboard/billing/settings");
  revalidatePath("/pos");
  return { success: true };
}

export async function sendInvoiceBillEmailAction(input: {
  invoiceId: string;
  recipientEmail: string;
}): Promise<{
  success?: boolean;
  emailSent?: boolean;
  emailError?: string;
  gmailComposeUrl?: string;
  error?: string;
}> {
  const email = input.recipientEmail.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return { error: "Please enter a valid customer email address." };
  }

  let ctx;
  try {
    ctx = await requirePosStaff();
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: inv } = await supabase
    .from("invoices")
    .select(
      "id, invoice_number, public_token, grand_total, amount_due, currency, customer_snapshot, outlet_snapshot, order:orders(order_number)"
    )
    .eq("id", input.invoiceId)
    .eq("organisation_id", ctx.activeOrganisation!.id)
    .maybeSingle();

  if (!inv) return { error: "Invoice not found." };

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || `${proto}://${host}`;
  const billUrl = `${origin.replace(/\/$/, "")}/bill/${inv.public_token}`;

  const outletSnap = (inv.outlet_snapshot ?? {}) as {
    organisation_name?: string;
    outlet_name?: string;
  };
  const custSnap = (inv.customer_snapshot ?? {}) as { name?: string };
  const orderRel = inv.order as unknown as { order_number?: string } | null;

  const payload = {
    recipientEmail: email,
    organisationName: outletSnap.organisation_name ?? ctx.activeOrganisation!.name,
    outletName: outletSnap.outlet_name ?? ctx.activeOutlet?.name ?? "Restaurant",
    invoiceNumber: inv.invoice_number,
    orderNumber: orderRel?.order_number ?? inv.invoice_number,
    grandTotal: formatMoney(Number(inv.grand_total), inv.currency || "INR"),
    amountDue: formatMoney(Number(inv.amount_due), inv.currency || "INR"),
    billUrl,
    customerName: custSnap.name ?? null,
  };

  const res = await sendInvoiceBillEmail(payload);
  const { subject, textBody } = buildInvoiceBillEmailBody(payload);
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;

  return {
    success: true,
    emailSent: res.emailSent,
    emailError: res.emailError,
    gmailComposeUrl,
  };
}

export async function initiatePublicBillRazorpayAction(secureToken: string): Promise<{
  configured: boolean;
  razorpayOrderId?: string;
  razorpayKeyId?: string;
  amount?: number;
  error?: string;
}> {
  if (!isRazorpayConfigured()) {
    return {
      configured: false,
      error: "Razorpay gateway is not configured for online payments yet.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { configured: true, error: "Database not configured." };

  const { data } = await supabase.rpc("get_public_bill_by_token", {
    p_public_token: secureToken.trim(),
  });
  if (!data) {
    return { configured: true, error: "Bill not found." };
  }

  const bill = data as { invoice_number: string; amount_due: number; currency: string };
  const amountDue = Number(bill.amount_due || 0);
  if (amountDue <= 0) {
    return { configured: true, error: "This bill is already paid in full." };
  }

  try {
    const rzpOrder = await createRazorpayOrder({
      amountPaise: Math.round(amountDue * 100),
      currency: bill.currency || "INR",
      receipt: bill.invoice_number,
    });
    return {
      configured: true,
      razorpayOrderId: rzpOrder.id,
      razorpayKeyId: getRazorpayPublicKeyId() ?? undefined,
      amount: amountDue,
    };
  } catch (e) {
    return {
      configured: true,
      error: e instanceof Error ? e.message : "Failed to initiate payment.",
    };
  }
}
