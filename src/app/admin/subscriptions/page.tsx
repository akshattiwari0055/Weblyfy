import Link from "next/link";
import { CreditCard, Clock, AlertTriangle, CheckCircle2 } from "lucide-react";
import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

const STATUS_BADGE: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  trialing: "bg-sky-50 text-sky-700",
  past_due: "bg-amber-50 text-amber-700",
  pending: "bg-slate-100 text-slate-700",
  cancelled: "bg-rose-50 text-rose-700",
  suspended: "bg-rose-50 text-rose-700",
  expired: "bg-slate-100 text-slate-600",
};

export default async function AdminSubscriptionsPage() {
  const data = await getAdminSaaSBillingData();
  const subs = data.subscriptions;

  const activeCount = subs.filter((s) => s.subscription_status === "active").length;
  const trialCount = subs.filter((s) => s.subscription_status === "trialing").length;
  const pastDueCount = subs.filter((s) => s.subscription_status === "past_due").length;
  const mrr = subs
    .filter((s) => s.subscription_status === "active")
    .reduce(
      (sum, s) =>
        sum +
        (s.billing_interval === "annual"
          ? Math.round((s.annual_price ?? 0) / 12)
          : s.monthly_price ?? 0),
      0
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Platform Subscriptions
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Live SaaS subscriptions across all Weblyfy restaurant &amp; hotel organisations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/plans"
            className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
          >
            Manage Plans
          </Link>
          <Link
            href="/admin/revenue"
            className="rounded-lg bg-[#E62E4D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#D12240]"
          >
            Revenue Dashboard
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Monthly Recurring Revenue</span>
            <CreditCard className="h-4 w-4 text-[#E62E4D]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{formatMoney(mrr)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Active Paid</span>
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Active Trials</span>
            <Clock className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{trialCount}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Past Due</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{pastDueCount}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {subs.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#64748B]">
            No organisation subscriptions recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Organisation</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">Interval</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Period End</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {subs.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3 font-medium text-[#111827]">
                      {s.organisation_name}
                    </td>
                    <td className="px-5 py-3 text-[#111827]">{s.plan_name}</td>
                    <td className="px-5 py-3 capitalize text-[#64748B]">
                      {s.billing_interval}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          STATUS_BADGE[s.subscription_status] ?? "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {s.subscription_status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[#64748B]">
                      {s.current_period_end
                        ? new Date(s.current_period_end).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/subscriptions/${s.id}`}
                        className="text-xs font-semibold text-[#E62E4D] hover:underline"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
