import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { generateOrganisationInsights } from "@/services/ai-insights-service";

export const dynamic = "force-dynamic";

export default async function AiInventoryInsightsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const insights = await generateOrganisationInsights(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Demand Recommendations</h1>
          <p className="mt-1 text-sm text-[#64748B]">Human approval required — review suggested reorder quantities before creating a PO.</p>
        </div>
        <Link href="/dashboard/inventory/purchase-orders/new" className="rounded-lg bg-[#E62E4D] px-4 py-2 text-xs font-semibold text-white">
          Create PO
        </Link>
      </div>
      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {insights.lowStockRecommendations.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">All inventory items are above reorder levels.</div>
        ) : (
          insights.lowStockRecommendations.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-[#111827]">{r.name}</p>
                <p className="text-xs text-[#64748B]">Current: {r.currentStock} {r.unit} (Reorder at {r.reorderLevel})</p>
              </div>
              <span className="font-semibold text-[#E62E4D]">Suggested Order: {r.suggestedOrderQty} {r.unit}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
