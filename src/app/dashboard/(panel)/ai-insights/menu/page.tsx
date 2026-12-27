import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { generateOrganisationInsights } from "@/services/ai-insights-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AiMenuInsightsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const insights = await generateOrganisationInsights(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Menu Intelligence</h1>
        <p className="mt-1 text-sm text-[#64748B]">Top performers and underperforming dishes (recommendations only — prices are never auto-modified).</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-base font-semibold text-[#111827]">Top Performing Items</h2>
          <div className="mt-3 divide-y divide-[#E5E7EB]">
            {insights.topMenuItems.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">Insufficient order data.</p>
            ) : (
              insights.topMenuItems.map((i) => (
                <div key={i.name} className="flex justify-between py-2.5 text-sm">
                  <span>{i.name} ({i.qty} sold)</span>
                  <span className="font-semibold">{formatMoney(i.rev)}</span>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-base font-semibold text-[#111827]">Low Volume Items</h2>
          <div className="mt-3 divide-y divide-[#E5E7EB]">
            {insights.lowMenuItems.length === 0 ? (
              <p className="text-xs text-[#64748B] py-4">Insufficient order data.</p>
            ) : (
              insights.lowMenuItems.map((i) => (
                <div key={i.name} className="flex justify-between py-2.5 text-sm">
                  <span>{i.name} ({i.qty} sold)</span>
                  <span className="font-semibold">{formatMoney(i.rev)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
