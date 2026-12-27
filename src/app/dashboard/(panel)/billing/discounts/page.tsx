import type { Metadata } from "next";
import { DiscountsView } from "@/components/billing/discounts-view";
import {
  getBillingDashboardData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "Discounts & Coupons",
};

export default async function BillingDiscountsPage() {
  const { ctx, outlet } = await requirePosOutletContext();
  if (!outlet || !ctx.activeOrganisation) return null;

  const data = await getBillingDashboardData(
    outlet.id,
    ctx.activeOrganisation.id
  );
  return <DiscountsView discounts={data.discounts} />;
}
