import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function SalesAnalyticsPage({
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

  const byMethod = new Map<string, number>();
  for (const p of data.payments.filter((x) => x.status === "completed")) {
    byMethod.set(p.payment_method, (byMethod.get(p.payment_method) ?? 0) + Number(p.amount));
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Sales Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">Payment method distribution and revenue breakdown.</p>
      </div>
      <AnalyticsToolbar />

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="text-base font-semibold text-[#111827]">Payment Method Distribution</h2>
        {byMethod.size === 0 ? (
          <p className="mt-4 text-sm text-[#64748B]">No completed payments in the selected period.</p>
        ) : (
          <div className="mt-4 divide-y divide-[#E5E7EB]">
            {Array.from(byMethod.entries()).map(([method, total]) => (
              <div key={method} className="flex items-center justify-between py-3 text-sm">
                <span className="capitalize font-medium text-[#111827]">{method.replace(/_/g, " ")}</span>
                <span className="font-semibold text-[#111827]">{formatMoney(total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
