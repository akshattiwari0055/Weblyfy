import type { Metadata } from "next";
import Link from "next/link";
import { BillingOverviewView } from "@/components/billing/billing-overview-view";
import { Button } from "@/components/ui/button";
import {
  getBillingDashboardData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "Billing & Payments",
};

export default async function BillingOverviewPage() {
  const { ctx, outlet } = await requirePosOutletContext();
  if (!outlet || !ctx.activeOrganisation) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">No Outlet Selected</h1>
        <Button asChild className="bg-[#E62E4D] text-white">
          <Link href="/dashboard/outlets/new">Create Outlet</Link>
        </Button>
      </div>
    );
  }

  const data = await getBillingDashboardData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <BillingOverviewView
      outletName={outlet.name}
      invoices={data.invoices}
      payments={data.payments}
      refunds={data.refunds}
    />
  );
}
