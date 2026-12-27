import { notFound } from "next/navigation";
import { LiteBookingTracker } from "@/components/lite/lite-booking-tracker";
import { getLiteBookingByToken } from "@/services/lite-ordering-service";

export const dynamic = "force-dynamic";

export default async function LiteBookingTrackingPage({
  params,
}: {
  params: Promise<{ businessSlug: string; bookingToken: string }>;
}) {
  const { bookingToken } = await params;
  const booking = await getLiteBookingByToken(bookingToken);

  if (!booking) notFound();

  return <LiteBookingTracker initialBooking={booking} />;
}
