import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function MenuAnalyticsPage({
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

  const itemAgg = new Map<string, { name: string; qty: number; rev: number }>();
  for (const line of data.orderItems) {
    const key = line.menu_item_id || line.item_name;
    const prev = itemAgg.get(key) ?? { name: line.item_name, qty: 0, rev: 0 };
    prev.qty += Number(line.quantity || 0);
    prev.rev += Number(line.total_price || 0);
    itemAgg.set(key, prev);
  }
  const ranked = Array.from(itemAgg.values()).sort((a, b) => b.qty - a.qty);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Menu Engineering &amp; Item Performance</h1>
        <p className="mt-1 text-sm text-[#64748B]">Top-selling and revenue-driving dishes from live order items.</p>
      </div>
      <AnalyticsToolbar />
      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {ranked.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No ordered menu items in this period.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Dish</th>
                <th className="px-5 py-3">Units Sold</th>
                <th className="px-5 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {ranked.slice(0, 30).map((r) => (
                <tr key={r.name}>
                  <td className="px-5 py-3 font-medium text-[#111827]">{r.name}</td>
                  <td className="px-5 py-3">{r.qty}</td>
                  <td className="px-5 py-3 font-semibold">{formatMoney(r.rev)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
