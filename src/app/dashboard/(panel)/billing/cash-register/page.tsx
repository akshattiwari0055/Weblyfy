import type { Metadata } from "next";
import { CashRegisterView } from "@/components/billing/cash-register-view";
import {
  getBillingDashboardData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "Cash Register",
};

export default async function BillingCashRegisterPage() {
  const { ctx, outlet } = await requirePosOutletContext();
  if (!outlet || !ctx.activeOrganisation) return null;

  const data = await getBillingDashboardData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <CashRegisterView
      outletId={outlet.id}
      outletName={outlet.name}
      openSession={data.registerSession}
      history={data.registerHistory}
      movements={data.movements}
    />
  );
}
