import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, BrainCircuit, Sparkles } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { generateOrganisationInsights } from "@/services/ai-insights-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AiInsightsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const insights = await generateOrganisationInsights(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">AI Insights Engine</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Source period: {insights.sourcePeriod} • Engine: {insights.providerLabel} • Confidence: {insights.confidence}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/ai-insights/forecast" className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]">Forecast</Link>
          <Link href="/dashboard/ai-insights/inventory" className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]">Inventory</Link>
          <Link href="/dashboard/ai-insights/menu" className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]">Menu</Link>
          <Link href="/dashboard/ai-insights/customers" className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827]">Customers</Link>
        </div>
      </div>

      {!insights.aiConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <BrainCircuit className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <strong>External LLM API Key Not Configured:</strong> Running in transparent rules-based statistical mode. Configure <code className="font-mono">OPENAI_API_KEY</code> or <code className="font-mono">GEMINI_API_KEY</code> in server environment variables to enable LLM commentary. No automated price or stock changes are ever performed without human approval.
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">7-Day Projected Revenue</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {insights.forecast7Days !== null ? formatMoney(insights.forecast7Days) : "Insufficient data"}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">30-Day Projected Revenue</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {insights.forecast30Days !== null ? formatMoney(insights.forecast30Days) : "Insufficient data"}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Low-Stock Reorder Alerts</p>
          <p className="mt-2 text-2xl font-bold text-[#E62E4D]">{insights.lowStockRecommendations.length}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
          <Sparkles className="h-4 w-4 text-[#E62E4D]" />
          {insights.aiSummary ? "Gemini Executive Summary & Anomaly Detection" : "Anomaly Detection"}
        </div>
        {insights.aiSummary && (
          <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#111827] whitespace-pre-line">
            {insights.aiSummary}
          </div>
        )}
        {insights.anomalies.length === 0 ? (
          <p className="text-xs text-[#64748B]">No abnormal wastage or refund anomalies detected in the last 30 days.</p>
        ) : (
          <ul className="space-y-2 text-xs text-rose-700">
            {insights.anomalies.map((a) => (
              <li key={a} className="flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5" /> {a}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
