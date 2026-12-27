import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { AdminPlansView } from "@/components/subscriptions/admin-plans-view";

export const dynamic = "force-dynamic";

export default async function AdminPlansPage() {
  const data = await getAdminSaaSBillingData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Subscription Plans
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Configure Weblyfy SaaS pricing tiers, trial durations, usage limits, and feature entitlements.
        </p>
      </div>

      <AdminPlansView plans={data.plans} />
    </div>
  );
}
