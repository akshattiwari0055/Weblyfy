import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function OrdersAnalyticsPage({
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

  const byType = new Map<string, number>();
  for (const o of data.orders) {
    const t = o.order_type || "dine_in";
    byType.set(t, (byType.get(t) ?? 0) + 1);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Order Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">Order volume by dining channel and recent transactions.</p>
      </div>
      <AnalyticsToolbar />

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from(byType.entries()).map(([type, count]) => (
          <div key={type} className="rounded-xl border border-[#E5E7EB] bg-white p-5">
            <p className="text-xs uppercase text-[#64748B]">{type.replace(/_/g, " ")}</p>
            <p className="mt-2 text-2xl font-bold text-[#111827]">{count}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {data.orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No orders found in this date range.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Order #</th>
                <th className="px-5 py-3">Channel</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.orders.slice(0, 25).map((o) => (
                <tr key={o.id}>
                  <td className="px-5 py-3 font-medium text-[#111827]">{o.order_number}</td>
                  <td className="px-5 py-3 capitalize text-[#64748B]">{(o.order_type || "dine_in").replace(/_/g, " ")}</td>
                  <td className="px-5 py-3 capitalize text-[#64748B]">{o.status}</td>
                  <td className="px-5 py-3 font-semibold">{formatMoney(Number(o.total_amount))}</td>
                  <td className="px-5 py-3 text-xs text-[#64748B]">{new Date(o.created_at).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
