import type { Metadata } from "next";
import { RefundsView } from "@/components/billing/refunds-view";
import {
  getBillingDashboardData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "Refunds",
};

export default async function BillingRefundsPage() {
  const { ctx, isManager, outlet } = await requirePosOutletContext();
  if (!outlet || !ctx.activeOrganisation) return null;

  const data = await getBillingDashboardData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <RefundsView
      refunds={data.refunds}
      payments={data.payments}
      isManager={isManager}
    />
  );
}
