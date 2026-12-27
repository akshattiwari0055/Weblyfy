"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, CreditCard } from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionPlanRecord } from "@/constants/subscriptions";
import { formatMoney } from "@/constants/ordering";
import { createSubscriptionCheckoutAction } from "@/services/subscription-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SubscriptionCheckoutView({
  plan,
  initialInterval,
  organisationName,
}: {
  plan: SubscriptionPlanRecord;
  initialInterval: "monthly" | "annual";
  organisationName: string;
}) {
  const [interval, setInterval] = React.useState<"monthly" | "annual">(
    initialInterval
  );
  const [couponCode, setCouponCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [checkoutResult, setCheckoutResult] = React.useState<{
    invoiceNumber: string;
    totalAmount: number;
    gatewayConfigured: boolean;
    razorpayOrderId?: string;
  } | null>(null);

  const subtotal =
    interval === "annual" ? plan.annual_price : plan.monthly_price;

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createSubscriptionCheckoutAction({
      planId: plan.id,
      billingInterval: interval,
      couponCode: couponCode.trim() || undefined,
    });
    setBusy(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    setCheckoutResult({
      invoiceNumber: res.invoiceNumber ?? "",
      totalAmount: res.totalAmount ?? subtotal,
      gatewayConfigured: res.gatewayConfigured,
      razorpayOrderId: res.razorpayOrderId,
    });
    toast.success(`Subscription invoice ${res.invoiceNumber} created.`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="outline" size="sm">
        <Link href="/dashboard/subscription/plans">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Plans
        </Link>
      </Button>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold">
            Subscribe to {plan.name} Plan
          </h1>
          <p className="text-xs text-muted-foreground">
            Billing for {organisationName}
          </p>
        </div>

        {checkoutResult ? (
          <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-5">
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
              <p className="font-semibold">
                Invoice {checkoutResult.invoiceNumber} Generated
              </p>
            </div>
            <p className="text-sm">
              Total Payable:{" "}
              <strong className="font-mono">
                {formatMoney(checkoutResult.totalAmount, plan.currency)}
              </strong>{" "}
              (incl. GST)
            </p>
            {!checkoutResult.gatewayConfigured ? (
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Razorpay credentials (<code>RAZORPAY_KEY_ID</code>,{" "}
                <code>RAZORPAY_KEY_SECRET</code>) are not configured yet. Once
                configured, Razorpay Checkout &amp; webhook verification at{" "}
                <code>/api/webhooks/razorpay-subscription</code> will activate
                this subscription automatically.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Razorpay Order ID: <code>{checkoutResult.razorpayOrderId}</code>
                . Awaiting verified gateway webhook confirmation.
              </p>
            )}
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/subscription/invoices">
                View Subscription Invoices
              </Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setInterval("monthly")}
                className={`rounded-xl border p-3 text-left text-sm ${
                  interval === "monthly"
                    ? "border-[#E62E4D] bg-[#E62E4D]/10"
                    : "border-border"
                }`}
              >
                <p className="font-semibold">Monthly</p>
                <p className="font-mono text-xs">
                  {formatMoney(plan.monthly_price, plan.currency)}/mo
                </p>
              </button>
              <button
                type="button"
                onClick={() => setInterval("annual")}
                className={`rounded-xl border p-3 text-left text-sm ${
                  interval === "annual"
                    ? "border-[#E62E4D] bg-[#E62E4D]/10"
                    : "border-border"
                }`}
              >
                <p className="font-semibold">Annual</p>
                <p className="font-mono text-xs">
                  {formatMoney(plan.annual_price, plan.currency)}/yr
                </p>
              </button>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Promotional Coupon (optional)</Label>
              <Input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="E.g. LAUNCH20"
              />
            </div>

            <div className="rounded-xl bg-muted/40 p-4 text-sm space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono">
                  {formatMoney(subtotal, plan.currency)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Applicable platform GST &amp; coupon discounts are calculated
                server-side upon checkout creation.
              </p>
            </div>

            <Button
              type="submit"
              disabled={busy}
              className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              <CreditCard className="mr-1.5 h-4 w-4" />
              Proceed to Checkout
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
