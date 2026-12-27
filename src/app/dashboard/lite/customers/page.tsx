import { LiteCustomersView } from "@/components/lite/lite-history-customers-notifications";
import { getLiteHistoryAndCustomers } from "@/services/lite-ops-service";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteCustomersPage() {
  const ctx = await requireLiteDashboardContext();
  const { customers } = await getLiteHistoryAndCustomers(
    ctx.activeOrganisation!.id
  );

  return <LiteCustomersView customers={customers} />;
}
