import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getStockCounts } from "@/services/inventory-service";

export const dynamic = "force-dynamic";

export default async function StockCountsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const counts = await getStockCounts(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Physical Stock Counts</h1>
        <p className="mt-1 text-sm text-[#64748B]">Audit physical kitchen stock against system balances.</p>
      </div>
      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {counts.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">
            No physical stock counts recorded yet. Use Stock Movements for manual audit adjustments.
          </div>
        ) : (
          counts.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-[#111827]">{c.count_number}</p>
                <p className="text-xs text-[#64748B]">{c.outlet?.name} • {c.status}</p>
              </div>
              <span className="text-xs text-[#64748B]">{new Date(c.created_at).toLocaleDateString("en-IN")}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
