import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerSubscriptionData } from "@/services/subscription-service";
import { OwnerSubscriptionView } from "@/components/subscriptions/owner-subscription-view";

export const dynamic = "force-dynamic";

export default async function OwnerSubscriptionPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) {
    redirect("/onboarding/restaurant");
  }

  const data = await getOwnerSubscriptionData(ctx.activeOrganisation.id);
  const currentPlan = data.plans.find((p) => p.id === data.activeSub?.plan_id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Subscription &amp; Billing
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage your Weblyfy Restaurant OS plan, usage limits, and SaaS invoices.
        </p>
      </div>

      <OwnerSubscriptionView
        activeSub={data.activeSub}
        invoices={data.invoices}
        outletCount={data.outletCount}
        maxOutlets={currentPlan?.usage_limits?.max_outlets ?? 1}
        staffCount={data.staffCount}
        maxStaff={currentPlan?.usage_limits?.max_staff ?? 5}
      />
    </div>
  );
}
