"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import type {
  OrganisationSubscriptionRecord,
  SubscriptionPlanRecord,
} from "@/constants/subscriptions";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import { upgradeLiteToProAction } from "@/services/lite-ops-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const LITE_FEATURES = [
  "Digital business card & /b/[slug] storefront",
  "Printable counter & poster QR codes",
  "Product & service catalogue",
  "Customer orders & appointment bookings",
  "Simple mobile-first owner dashboard",
];

const PRO_FEATURES = [
  "Everything in Weblyfy Lite (preserved seamlessly)",
  "Visual Table & Floor Management",
  "Live Kitchen Display System (KDS)",
  "Waiter & Staff Role Management",
  "Full POS Terminal & GST Invoicing",
  "Inventory, Recipes & Wastage Control",
  "Customer CRM, Loyalty & Analytics",
  "Multi-Outlet Management",
];

export function LiteUpgradeView({
  organisationName,
  businessMode,
  plans,
  activeSub,
}: {
  organisationName: string;
  businessMode: "lite" | "pro";
  plans: SubscriptionPlanRecord[];
  activeSub: OrganisationSubscriptionRecord | null;
}) {
  const router = useRouter();
  const [interval, setInterval] = React.useState<"monthly" | "annual">("monthly");
  const [upgrading, setUpgrading] = React.useState(false);

  async function handleUpgrade(planId?: string) {
    setUpgrading(true);
    const res = await upgradeLiteToProAction(planId);
    setUpgrading(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Upgraded to Weblyfy Pro! All your Lite data and QR codes are preserved.");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={businessMode === "lite" ? "/dashboard/lite" : "/dashboard"}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <Badge variant="outline" className="capitalize">
          Current Mode: Weblyfy {businessMode}
        </Badge>
      </div>

      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E62E4D]">
          <Sparkles className="h-4 w-4" />
          One Platform • Seamless Upgrade
        </div>
        <h1 className="text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
          Upgrade {organisationName} to Weblyfy Pro
        </h1>
        <p className="text-sm text-[#64748B]">
          Keep your existing public URL, QR code, products, orders, bookings, and
          customers while unlocking tables, KDS, POS, staff, and inventory.
        </p>

        {activeSub && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F8FAFC] dark:bg-[#182131] p-4 text-xs">
            <div>
              <p className="font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Current Subscription: {activeSub.plan_name ?? "Active Plan"}
              </p>
              <p className="text-[#64748B] capitalize">
                Status: {activeSub.subscription_status}
              </p>
            </div>
            {businessMode === "lite" &&
              ["active", "trialing"].includes(activeSub.subscription_status) && (
                <Button
                  size="sm"
                  disabled={upgrading}
                  onClick={() => void handleUpgrade()}
                  className="bg-[#E62E4D] text-white hover:bg-[#d12543]"
                >
                  {upgrading ? "Upgrading..." : "Activate Weblyfy Pro Now"}
                </Button>
              )}
          </div>
        )}
      </section>

      {/* Feature Comparison */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 space-y-4">
          <h2 className="text-base font-bold">Weblyfy Lite</h2>
          <ul className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            {LITE_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border-2 border-[#E62E4D]/40 bg-white dark:bg-[#111827] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Weblyfy Pro</h2>
            <Badge className="bg-[#E62E4D] text-white">Full Restaurant OS</Badge>
          </div>
          <ul className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-[#E62E4D] shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Configured Plans from DB */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
            Available Plans
          </h2>
          {plans.length > 0 && (
            <div className="flex rounded-xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInterval("monthly")}
                className={cn(
                  "rounded-lg px-3 py-1.5",
                  interval === "monthly" ? "bg-[#111827] text-white" : "text-[#64748B]"
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setInterval("annual")}
                className={cn(
                  "rounded-lg px-3 py-1.5",
                  interval === "annual" ? "bg-[#111827] text-white" : "text-[#64748B]"
                )}
              >
                Annual
              </button>
            </div>
          )}
        </div>

        {plans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-10 text-center space-y-2">
            <p className="text-sm font-semibold">Pricing coming soon / Contact sales</p>
            <p className="text-xs text-[#64748B]">
              No public subscription plans are configured in the platform admin yet.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => {
              const price =
                interval === "annual" ? plan.annual_price : plan.monthly_price;
              return (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold">{plan.name}</h3>
                      {plan.is_featured && (
                        <Badge variant="outline">Recommended</Badge>
                      )}
                    </div>
                    {plan.description && (
                      <p className="text-xs text-[#64748B]">{plan.description}</p>
                    )}
                    <p className="text-2xl font-bold">
                      {price > 0 ? formatMoney(price) : "Custom"}
                      {price > 0 && (
                        <span className="text-xs font-normal text-[#64748B]">
                          /{interval === "annual" ? "yr" : "mo"}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    {businessMode === "lite" && plan.trial_days > 0 && !activeSub && (
                      <Button
                        type="button"
                        disabled={upgrading}
                        onClick={() => void handleUpgrade(plan.id)}
                        className="w-full bg-[#E62E4D] text-white hover:bg-[#d12543]"
                      >
                        Start {plan.trial_days}-Day Trial &amp; Upgrade
                      </Button>
                    )}
                    <Button asChild variant="outline" className="w-full">
                      <Link
                        href={`/dashboard/subscription/checkout?plan=${plan.id}&interval=${interval}`}
                      >
                        Proceed to Checkout
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="flex items-center justify-center gap-1.5 text-xs text-[#64748B]">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        Upgrading preserves your public URL, QR code, products, orders, and customers.
      </p>
    </div>
  );
}
