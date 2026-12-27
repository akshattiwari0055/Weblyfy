"use server";

import {
  placeOrderInputSchema,
  serviceRequestInputSchema,
  type PlaceOrderInput,
  type ServiceRequestInput,
} from "@/lib/validations/ordering";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface PlaceOrderResult {
  success: boolean;
  error?: string;
  orderToken?: string;
  orderNumber?: string;
  totalAmount?: number;
  currency?: string;
  duplicate?: boolean;
}

export async function placePublicOrderAction(
  input: PlaceOrderInput
): Promise<PlaceOrderResult> {
  const parsed = placeOrderInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid order details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      success: false,
      error: "Ordering service is unavailable. Check Supabase configuration.",
    };
  }

  const { data, error } = await supabase.rpc("place_public_order", {
    p_qr_token: parsed.data.qrToken,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_customer_name: parsed.data.customerName || null,
    p_customer_phone: parsed.data.customerPhone || null,
    p_special_instructions: parsed.data.specialInstructions || null,
    p_items: parsed.data.items,
  });

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Unable to place your order. Please try again.",
    };
  }

  const result = data as {
    order_token: string;
    order_number: string;
    total_amount: number;
    currency: string;
    duplicate?: boolean;
  };

  return {
    success: true,
    orderToken: result.order_token,
    orderNumber: result.order_number,
    totalAmount: result.total_amount,
    currency: result.currency,
    duplicate: Boolean(result.duplicate),
  };
}

export interface ServiceRequestResult {
  success: boolean;
  rateLimited?: boolean;
  message?: string;
  error?: string;
}

export async function createServiceRequestAction(
  input: ServiceRequestInput
): Promise<ServiceRequestResult> {
  const parsed = serviceRequestInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid service request.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      success: false,
      error: "Service request is unavailable right now.",
    };
  }

  const { data, error } = await supabase.rpc("create_public_service_request", {
    p_qr_token: parsed.data.qrToken,
    p_request_type: parsed.data.requestType,
    p_notes: parsed.data.notes || null,
  });

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Unable to submit service request.",
    };
  }

  const res = data as {
    rate_limited?: boolean;
    message?: string;
  };

  if (res.rate_limited) {
    return {
      success: false,
      rateLimited: true,
      message:
        res.message ??
        "Your previous request is already with our staff. Please wait a moment.",
    };
  }

  return {
    success: true,
    message: "Request sent to your server.",
  };
}

export async function submitQuickOrderFeedbackAction(input: {
  orderToken: string;
  rating: number;
  message?: string;
}): Promise<{ success?: boolean; error?: string }> {
  if (!input.orderToken || input.rating < 1 || input.rating > 5) {
    return { error: "Please select a rating between 1 and 5 stars." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("submit_quick_order_feedback", {
    p_order_token: input.orderToken.trim(),
    p_rating: Math.round(input.rating),
    p_message: input.message?.trim() || null,
  });

  if (error) return { error: error.message };
  return { success: true };
}
