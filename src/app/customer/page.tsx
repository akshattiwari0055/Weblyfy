import type { Metadata } from "next";
import Link from "next/link";
import { Award, ClipboardList, Gift, Ticket } from "lucide-react";
import { CustomerShell } from "@/components/customer-portal/customer-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAuthContext } from "@/lib/auth/session";
import { getCustomerPortalData } from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "Customer Rewards",
};

export default async function CustomerDashboardPage() {
  const ctx = await requireAuthContext();
  const data = await getCustomerPortalData(ctx.userId);
  const name = ctx.profile?.full_name || ctx.email.split("@")[0] || "Guest";

  return (
    <CustomerShell name={name}>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-6">
          <div>
            <h1 className="text-2xl font-bold">Welcome, {name}</h1>
            <p className="text-sm text-muted-foreground">
              {data?.tierName
                ? `${data.tierName} Member`
                : "Your dining rewards & order history"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Points Balance</p>
            <p className="text-3xl font-bold font-mono text-[#E62E4D]">
              {data?.pointsBalance ?? 0}
            </p>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/customer/loyalty"
            className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/50"
          >
            <Award className="h-5 w-5 text-[#E62E4D]" />
            <p className="mt-2 font-semibold text-sm">Points Ledger</p>
            <p className="text-xs text-muted-foreground">
              {data?.transactions.length ?? 0} transactions
            </p>
          </Link>
          <Link
            href="/customer/rewards"
            className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/50"
          >
            <Gift className="h-5 w-5 text-[#E62E4D]" />
            <p className="mt-2 font-semibold text-sm">Rewards</p>
            <p className="text-xs text-muted-foreground">
              {data?.rewards.length ?? 0} available
            </p>
          </Link>
          <Link
            href="/customer/orders"
            className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/50"
          >
            <ClipboardList className="h-5 w-5 text-[#E62E4D]" />
            <p className="mt-2 font-semibold text-sm">Order History</p>
            <p className="text-xs text-muted-foreground">
              {data?.orders.length ?? 0} orders
            </p>
          </Link>
          <div className="rounded-xl border border-border bg-surface p-4">
            <Ticket className="h-5 w-5 text-[#E62E4D]" />
            <p className="mt-2 font-semibold text-sm">Active Coupons</p>
            <p className="text-xs text-muted-foreground">
              {data?.coupons.length ?? 0} ready to apply
            </p>
          </div>
        </div>

        {data?.coupons && data.coupons.length > 0 && (
          <section className="rounded-2xl border border-border bg-surface p-5 space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Your Coupons
            </h2>
            <div className="flex flex-wrap gap-2">
              {data.coupons.map((c) => (
                <Badge key={c.id} variant="outline" className="font-mono">
                  {c.coupon_code}
                </Badge>
              ))}
            </div>
          </section>
        )}

        <div className="flex justify-end">
          <Button asChild variant="outline" size="sm">
            <Link href="/customer/profile">Manage Marketing Preferences</Link>
          </Button>
        </div>
      </div>
    </CustomerShell>
  );
}
