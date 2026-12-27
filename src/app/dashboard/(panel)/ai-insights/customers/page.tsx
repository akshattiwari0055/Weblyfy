import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { generateOrganisationInsights } from "@/services/ai-insights-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AiCustomerInsightsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const insights = await generateOrganisationInsights(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Customer Retention Intelligence</h1>
        <p className="mt-1 text-sm text-[#64748B]">Repeat visitors eligible for targeted loyalty or re-engagement campaigns.</p>
      </div>
      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {insights.atRiskCustomers.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">Insufficient customer history yet.</div>
        ) : (
          insights.atRiskCustomers.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
              <div>
                <p className="font-medium text-[#111827]">{c.full_name || "Guest Customer"}</p>
                <p className="text-xs text-[#64748B]">{c.total_orders} orders • {c.loyalty_points} pts</p>
              </div>
              <span className="font-semibold text-[#111827]">{formatMoney(Number(c.total_spent || 0))}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
