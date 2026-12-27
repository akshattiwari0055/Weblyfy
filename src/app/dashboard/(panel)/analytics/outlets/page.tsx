import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function OutletComparisonAnalyticsPage({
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
    days,
  });

  const rows = data.outlets.map((o) => {
    const outletOrders = data.orders.filter((ord) => ord.outlet_id === o.id && ord.status !== "cancelled");
    const revenue = outletOrders.reduce((s, ord) => s + Number(ord.total_amount || 0), 0);
    return { id: o.id, name: o.name, orders: outletOrders.length, revenue };
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Outlet Comparison</h1>
        <p className="mt-1 text-sm text-[#64748B]">Side-by-side revenue and order volume across all outlets.</p>
      </div>
      <AnalyticsToolbar />
      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
            <tr>
              <th className="px-5 py-3">Outlet</th>
              <th className="px-5 py-3">Orders</th>
              <th className="px-5 py-3">Gross Sales</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-medium text-[#111827]">{r.name}</td>
                <td className="px-5 py-3">{r.orders}</td>
                <td className="px-5 py-3 font-semibold">{formatMoney(r.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
