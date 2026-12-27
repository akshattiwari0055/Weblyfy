import { LiteBookingsInbox } from "@/components/lite/lite-owner-inboxes";
import { getOwnerLiteBookings } from "@/services/lite-ordering-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteBookingsPage() {
  const ctx = await requireLiteDashboardContext();
  const { bookings, rules, settings } = await getOwnerLiteBookings(
    ctx.activeOrganisation!.id
  );

  return (
    <LiteBookingsInbox
      bookings={bookings}
      rules={rules}
      settings={settings}
    />
  );
}
