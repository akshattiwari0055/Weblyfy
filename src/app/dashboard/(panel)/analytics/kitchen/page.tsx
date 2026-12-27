import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function KitchenAnalyticsPage({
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

  const completed = data.orders.filter((o) => ["ready", "served", "completed"].includes(o.status)).length;
  const cancelled = data.orders.filter((o) => o.status === "cancelled").length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Kitchen Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">Kitchen fulfilment throughput and cancellation tracking.</p>
      </div>
      <AnalyticsToolbar />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Total Kitchen Orders</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.orders.length}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Prepared / Completed</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{completed}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Cancelled / Rejected</p>
          <p className="mt-2 text-2xl font-bold text-rose-600">{cancelled}</p>
        </div>
      </div>
    </div>
  );
}
