"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Receipt, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type {
  OrganisationSubscriptionRecord,
  SubscriptionInvoiceRecord,
} from "@/constants/subscriptions";
import { formatMoney } from "@/constants/ordering";
import { cancelSubscriptionAtPeriodEndAction } from "@/services/subscription-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function OwnerSubscriptionView({
  activeSub,
  invoices,
  outletCount,
  maxOutlets,
  staffCount,
  maxStaff,
}: {
  activeSub: OrganisationSubscriptionRecord | null;
  invoices: SubscriptionInvoiceRecord[];
  outletCount: number;
  maxOutlets: number;
  staffCount: number;
  maxStaff: number;
}) {
  const router = useRouter();
  const [cancelling, setCancelling] = React.useState(false);

  async function handleCancel() {
    if (!activeSub) return;
    setCancelling(true);
    const res = await cancelSubscriptionAtPeriodEndAction(activeSub.id);
    setCancelling(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Subscription scheduled for cancellation at period end.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Subscription &amp; Plan
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your Weblyfy Restaurant OS plan, usage limits, and SaaS
            invoices.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/subscription/invoices">
              <Receipt className="mr-1.5 h-3.5 w-3.5" />
              Invoices
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/subscription/payment-methods">
              <CreditCard className="mr-1.5 h-3.5 w-3.5" />
              Payment Methods
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/subscription/history">History</Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href="/dashboard/subscription/plans">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              Change Plan
            </Link>
          </Button>
        </div>
      </div>

      {/* Current Subscription Card */}
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        {!activeSub ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">No Active Subscription</h2>
              <p className="text-sm text-muted-foreground">
                Start a free trial or choose a plan to unlock full multi-outlet
                operations.
              </p>
            </div>
            <Button asChild className="bg-[#E62E4D] text-white">
              <Link href="/dashboard/subscription/plans">View Plans</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">{activeSub.plan_name}</h2>
                  <Badge variant="outline" className="capitalize">
                    {activeSub.subscription_status.replace("_", " ")}
                  </Badge>
                  {activeSub.cancel_at_period_end && (
                    <Badge className="bg-amber-50 text-amber-800 border border-amber-200">
                      Cancels at period end
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground capitalize">
                  {activeSub.billing_interval} billing •{" "}
                  {activeSub.current_period_end
                    ? `Renews/ends ${new Date(
                        activeSub.current_period_end
                      ).toLocaleDateString("en-IN")}`
                    : "Pending activation"}
                </p>
              </div>

              {!activeSub.cancel_at_period_end &&
                ["trialing", "active"].includes(
                  activeSub.subscription_status
                ) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cancelling}
                    onClick={() => void handleCancel()}
                    className="border-rose-300 text-rose-600"
                  >
                    <ShieldAlert className="mr-1.5 h-3.5 w-3.5" />
                    Cancel at Period End
                  </Button>
                )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 border-t border-border pt-4">
              <div className="rounded-xl border border-border p-4">
                <p className="text-xs text-muted-foreground">Outlets Used</p>
                <p className="mt-1 font-mono text-lg font-bold">
                  {outletCount} / {maxOutlets}
                </p>
              </div>
              <div className="rounded-xl border border-border p-4">
                <p className="text-xs text-muted-foreground">
                  Active Staff Members
                </p>
                <p className="mt-1 font-mono text-lg font-bold">
                  {staffCount} / {maxStaff}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Recent SaaS Invoices */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Recent Subscription Invoices ({invoices.length})
        </h2>
        {invoices.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No subscription invoices issued yet.
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            {invoices.slice(0, 5).map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between rounded-xl border border-border p-3"
              >
                <div>
                  <p className="font-mono font-semibold">
                    {inv.invoice_number}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {inv.plan_name_snapshot}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold">
                    {formatMoney(inv.total_amount, inv.currency)}
                  </span>
                  <Badge variant="outline" className="capitalize">
                    {inv.invoice_status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
