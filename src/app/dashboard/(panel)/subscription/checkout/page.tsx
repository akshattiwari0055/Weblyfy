import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getActivePublicPlans } from "@/services/subscription-service";
import { SubscriptionCheckoutView } from "@/components/subscriptions/subscription-checkout-view";

export const dynamic = "force-dynamic";

export default async function OwnerSubscriptionCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; interval?: string }>;
}) {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) {
    redirect("/onboarding/restaurant");
  }

  const sp = await searchParams;
  const plans = await getActivePublicPlans();
  const selectedPlan =
    plans.find((p) => p.id === sp.plan || p.slug === sp.plan) ??
    plans.find((p) => p.is_featured) ??
    plans[0];

  if (!selectedPlan) {
    redirect("/dashboard/subscription/plans");
  }

  const initialInterval = sp.interval === "annual" ? "annual" : "monthly";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          href="/dashboard/subscription/plans"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Plans
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          Subscription Checkout
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Complete your Weblyfy Restaurant OS subscription payment securely.
        </p>
      </div>

      <SubscriptionCheckoutView
        plan={selectedPlan}
        initialInterval={initialInterval}
        organisationName={ctx.activeOrganisation.name}
      />
    </div>
  );
}
