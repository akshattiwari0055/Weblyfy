import { LiteHistoryView } from "@/components/lite/lite-history-customers-notifications";
import { getLiteHistoryAndCustomers } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteHistoryPage() {
  const ctx = await requireLiteDashboardContext();
  const { orders, bookings } = await getLiteHistoryAndCustomers(
    ctx.activeOrganisation!.id
  );

  return <LiteHistoryView orders={orders} bookings={bookings} />;
}
