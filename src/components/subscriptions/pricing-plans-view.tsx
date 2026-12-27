"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionPlanRecord } from "@/constants/subscriptions";
import { formatMoney } from "@/constants/ordering";
import { cn } from "@/lib/utils/cn";
import { startTrialAction } from "@/services/subscription-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function PricingPlansView({
  plans,
  isAuthenticatedOwner = false,
  trialEligible = true,
  currentPlanId = null,
}: {
  plans: SubscriptionPlanRecord[];
  isAuthenticatedOwner?: boolean;
  trialEligible?: boolean;
  currentPlanId?: string | null;
}) {
  const router = useRouter();
  const [interval, setInterval] = React.useState<"monthly" | "annual">(
    "monthly"
  );
  const [busyPlanId, setBusyPlanId] = React.useState<string | null>(null);

  async function handleStartTrial(planId: string) {
    setBusyPlanId(planId);
    const res = await startTrialAction(planId);
    setBusyPlanId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Free trial activated!");
    router.push("/dashboard/subscription");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col items-center text-center space-y-3">
        <Badge className="bg-[#FFF1F3] text-[#E62E4D] border border-[#FECDD3]">
          Transparent SaaS Pricing
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Plans built for every restaurant &amp; hotel group
        </h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Start with a free trial and scale seamlessly across outlets, KDS
          screens, POS terminals, and customer loyalty.
        </p>

        <div className="inline-flex rounded-full border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setInterval("monthly")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
              interval === "monthly"
                ? "bg-[#E62E4D] text-white"
                : "text-muted-foreground"
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setInterval("annual")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors",
              interval === "annual"
                ? "bg-[#E62E4D] text-white"
                : "text-muted-foreground"
            )}
          >
            Annual (2 months free)
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => {
          const price =
            interval === "annual" ? plan.annual_price : plan.monthly_price;
          const isCustom = price === 0 && plan.slug === "enterprise";
          const isCurrent = currentPlanId === plan.id;

          return (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border bg-surface p-6 shadow-xs",
                plan.is_featured
                  ? "border-[#E62E4D] ring-1 ring-[#E62E4D]/30"
                  : "border-border"
              )}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">{plan.name}</h2>
                  {plan.is_featured && (
                    <Badge className="bg-[#E62E4D] text-white text-[10px]">
                      <Sparkles className="mr-1 h-3 w-3" />
                      Popular
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-muted-foreground min-h-[36px]">
                  {plan.description}
                </p>

                <div>
                  {isCustom ? (
                    <p className="text-3xl font-bold">Custom</p>
                  ) : (
                    <p className="text-3xl font-bold font-mono">
                      {formatMoney(price, plan.currency)}
                      <span className="text-xs font-normal text-muted-foreground">
                        /{interval === "annual" ? "yr" : "mo"}
                      </span>
                    </p>
                  )}
                </div>

                <ul className="space-y-2 border-t border-border pt-4 text-xs">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Up to {plan.usage_limits.max_outlets ?? 1} outlet(s)
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Up to {plan.usage_limits.max_staff ?? 10} staff members
                  </li>
                  {Object.entries(plan.feature_entitlements)
                    .filter(([, enabled]) => enabled)
                    .map(([key]) => (
                      <li
                        key={key}
                        className="flex items-center gap-2 capitalize"
                      >
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        {key.replaceAll("_", " ")}
                      </li>
                    ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2">
                {isAuthenticatedOwner ? (
                  isCurrent ? (
                    <Button disabled variant="outline" className="w-full">
                      Current Plan
                    </Button>
                  ) : isCustom ? (
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/register/restaurant">Contact Sales</Link>
                    </Button>
                  ) : (
                    <>
                      <Button
                        asChild
                        className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
                      >
                        <Link
                          href={`/dashboard/subscription/checkout?plan=${plan.id}&interval=${interval}`}
                        >
                          Subscribe Now
                        </Link>
                      </Button>
                      {trialEligible && plan.trial_days > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busyPlanId === plan.id}
                          onClick={() => void handleStartTrial(plan.id)}
                          className="w-full text-xs"
                        >
                          Start {plan.trial_days}-Day Free Trial
                        </Button>
                      )}
                    </>
                  )
                ) : (
                  <Button
                    asChild
                    className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
                  >
                    <Link href="/register/restaurant">Get Started</Link>
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
