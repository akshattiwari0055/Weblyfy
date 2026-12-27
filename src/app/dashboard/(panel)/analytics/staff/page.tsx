import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function StaffAnalyticsPage({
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

  const present = data.attendance.filter((a) => a.status === "present").length;
  const late = data.attendance.filter((a) => a.status === "late").length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Staff Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">Attendance and operational shift completion summary.</p>
      </div>
      <AnalyticsToolbar />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Attendance Logs</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.attendance.length}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">On-Time Check-Ins</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{present}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Late Arrivals</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">{late}</p>
        </div>
      </div>
    </div>
  );
}
