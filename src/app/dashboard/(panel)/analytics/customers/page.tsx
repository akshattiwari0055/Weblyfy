import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function CustomerAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");
  const sp = await searchParams;
  const days = Math.min(365, Math.max(1, Number(sp.days ?? 30) || 30));

  const data = await getOrganisationAnalytics({
    organisationId: ctx.activeOrganisation.id,
    outletId: ctx.activeOutlet?.id,
    days,
  });

  const totalSpent = data.customers.reduce((s, c) => s + Number(c.total_spent || 0), 0);
  const avgLtv = data.customers.length > 0 ? totalSpent / data.customers.length : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Customer Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">Customer acquisition, repeat visits, and lifetime value.</p>
      </div>
      <AnalyticsToolbar />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">CRM Customers</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.customers.length}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Average LTV</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{formatMoney(avgLtv)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Repeat Customer Rate</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.summary.repeatRate.toFixed(1)}%</p>
        </div>
      </div>
    </div>
  );
}
