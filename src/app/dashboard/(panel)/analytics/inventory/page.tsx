import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function InventoryAnalyticsPage({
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

  const valuation = data.inventoryItems.reduce(
    (s, i) => s + Number(i.current_stock) * Number(i.average_cost || i.purchase_price || 0),
    0
  );
  const totalWastage = data.wastageLogs.reduce((s, w) => s + Number(w.estimated_loss || 0), 0);
  const reorderNeeded = data.inventoryItems.filter(
    (i) => Number(i.current_stock) <= Number(i.reorder_level || 0)
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">Stock valuation, wastage losses, and reorder alerts.</p>
      </div>
      <AnalyticsToolbar />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Current Valuation</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{formatMoney(valuation)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Wastage Loss ({days}d)</p>
          <p className="mt-2 text-2xl font-bold text-rose-600">{formatMoney(totalWastage)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Items Needing Reorder</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{reorderNeeded}</p>
        </div>
      </div>
    </div>
  );
}
