import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { generateOrganisationInsights } from "@/services/ai-insights-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AiForecastPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const insights = await generateOrganisationInsights(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Sales &amp; Demand Forecast</h1>
        <p className="mt-1 text-sm text-[#64748B]">Based on {insights.sourcePeriod} • Confidence: {insights.confidence}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Avg Daily Orders</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{insights.avgDailyOrders}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Next 7 Days (Est.)</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{insights.forecast7Days !== null ? formatMoney(insights.forecast7Days) : "Insufficient data"}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Next 30 Days (Est.)</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{insights.forecast30Days !== null ? formatMoney(insights.forecast30Days) : "Insufficient data"}</p>
        </div>
      </div>
    </div>
  );
}
