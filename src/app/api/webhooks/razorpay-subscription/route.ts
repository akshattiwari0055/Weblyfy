import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/services/razorpay-service";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid subscription webhook signature" },
      { status: 401 }
    );
  }

  let event: { id?: string; event?: string };
  try {
    event = JSON.parse(rawBody) as { id?: string; event?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  return NextResponse.json({
    received: true,
    provider: "razorpay",
    eventId: event.id ?? null,
    eventType: event.event ?? null,
  });
}
