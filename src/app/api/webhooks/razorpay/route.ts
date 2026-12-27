import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/services/razorpay-service";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  let event: {
    id?: string;
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
  };
  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventId = event.id;
  const eventType = event.event ?? "unknown";
  const paymentEntity = event.payload?.payment?.entity;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey && eventId) {
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Idempotency: ignore duplicate webhook deliveries
    const { data: existingEvent } = await admin
      .from("razorpay_webhook_events")
      .select("event_id")
      .eq("event_id", eventId)
      .maybeSingle();

    if (existingEvent) {
      return NextResponse.json({
        received: true,
        duplicate: true,
        eventId,
        eventType,
      });
    }

    await admin.from("razorpay_webhook_events").insert({
      event_id: eventId,
      event_type: eventType,
      payload: event,
    });

    if (paymentEntity?.order_id) {
      if (eventType === "payment.captured" || eventType === "order.paid") {
        await admin
          .from("orders")
          .update({
            payment_status: "paid",
            razorpay_payment_id: paymentEntity.id ?? null,
          })
          .eq("razorpay_order_id", paymentEntity.order_id);
      } else if (eventType === "payment.failed") {
        await admin
          .from("orders")
          .update({
            payment_status: "failed",
            razorpay_payment_id: paymentEntity.id ?? null,
          })
          .eq("razorpay_order_id", paymentEntity.order_id)
          .neq("payment_status", "paid");
      }
    }
  }

  return NextResponse.json({
    received: true,
    eventId: eventId ?? null,
    eventType,
  });
}
