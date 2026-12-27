import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getActivePublicPlans, getOwnerSubscriptionData } from "@/services/subscription-service";
import { PricingPlansView } from "@/components/subscriptions/pricing-plans-view";

export const dynamic = "force-dynamic";

export default async function OwnerSubscriptionPlansPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) {
    redirect("/onboarding/restaurant");
  }

  const [plans, ownerData] = await Promise.all([
    getActivePublicPlans(),
    getOwnerSubscriptionData(ctx.activeOrganisation.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/subscription"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Subscription
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
            Choose Your Weblyfy Plan
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Start a free trial or upgrade your organisation&apos;s plan.
          </p>
        </div>
      </div>

      <PricingPlansView
        plans={plans}
        isAuthenticatedOwner={true}
        trialEligible={!ownerData.trialUsed && !ownerData.activeSub}
        currentPlanId={ownerData.activeSub?.plan_id ?? null}
      />
    </div>
  );
}
