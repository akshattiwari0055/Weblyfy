import { NextResponse } from "next/server";
import { getLiteOrderByToken } from "@/services/lite-ordering-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ orderToken: string }> }
) {
  const { orderToken } = await context.params;
  const order = await getLiteOrderByToken(orderToken);

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json(order, {
    headers: { "Cache-Control": "no-store" },
  });
}
