import { NextResponse } from "next/server";
import { getLiteBookingByToken } from "@/services/lite-ordering-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookingToken: string }> }
) {
  const { bookingToken } = await context.params;
  const booking = await getLiteBookingByToken(bookingToken);

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json(booking, {
    headers: { "Cache-Control": "no-store" },
  });
}
