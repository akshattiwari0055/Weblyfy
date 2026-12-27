import type { Metadata } from "next";
import { CustomerRewardsView } from "@/components/customer-portal/customer-rewards-view";
import { CustomerShell } from "@/components/customer-portal/customer-shell";
import { requireAuthContext } from "@/lib/auth/session";
import { getCustomerPortalData } from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Redeem Rewards",
};

export default async function CustomerRewardsPage() {
  const ctx = await requireAuthContext();
  const data = await getCustomerPortalData(ctx.userId);
  const name = ctx.profile?.full_name || ctx.email.split("@")[0] || "Guest";

  return (
    <CustomerShell name={name}>
      {data?.customer ? (
        <CustomerRewardsView
          customerId={data.customer.id}
          pointsBalance={data.pointsBalance}
          rewards={data.rewards}
          redemptions={data.redemptions}
        />
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center text-sm text-muted-foreground">
          Complete your first order at a participating restaurant to unlock
          rewards.
        </div>
      )}
    </CustomerShell>
  );
}
