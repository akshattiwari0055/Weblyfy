import type { Metadata } from "next";
import { BillingSettingsView } from "@/components/billing/billing-settings-view";
import {
  getBillingDashboardData,
  requirePosOutletContext,
} from "@/services/billing-service";
import { isRazorpayConfigured } from "@/services/razorpay-service";

export const metadata: Metadata = {
  title: "Billing & GST Settings",
};

export default async function BillingSettingsPage() {
  const { ctx, outlet } = await requirePosOutletContext();
  if (!outlet || !ctx.activeOrganisation) return null;

  const data = await getBillingDashboardData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <BillingSettingsView
      outletId={outlet.id}
      outletName={outlet.name}
      settings={data.settings}
      razorpayConfigured={isRazorpayConfigured()}
    />
  );
}
