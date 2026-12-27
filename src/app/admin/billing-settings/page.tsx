import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { AdminBillingSettingsView } from "@/components/subscriptions/admin-billing-settings-view";

export const dynamic = "force-dynamic";

export default async function AdminBillingSettingsPage() {
  const data = await getAdminSaaSBillingData();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Platform Billing Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Configure Weblyfy&apos;s GSTIN, SaaS invoice prefix, tax rate, and dunning grace period.
        </p>
      </div>

      <AdminBillingSettingsView settings={data.settings} />
    </div>
  );
}
