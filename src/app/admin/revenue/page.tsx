import { IndianRupee, TrendingUp, Users } from "lucide-react";
import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AdminRevenuePage() {
  const data = await getAdminSaaSBillingData();

  const activeSubs = data.subscriptions.filter(
    (s) => s.subscription_status === "active"
  );
  const mrr = activeSubs.reduce(
    (sum, s) =>
      sum +
      (s.billing_interval === "annual"
        ? Math.round((s.annual_price ?? 0) / 12)
        : s.monthly_price ?? 0),
    0
  );
  const arr = mrr * 12;
  const collectedRevenue = data.payments
    .filter((p) => p.payment_status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          SaaS Revenue Dashboard
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Live Monthly Recurring Revenue (MRR), ARR, and collected SaaS subscription revenue.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>MRR</span>
            <TrendingUp className="h-4 w-4 text-[#E62E4D]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">{formatMoney(mrr)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Projected ARR</span>
            <IndianRupee className="h-4 w-4 text-[#10B981]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">{formatMoney(arr)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Collected Cash</span>
            <Users className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">
            {formatMoney(collectedRevenue)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="text-base font-semibold text-[#111827]">Plan Breakdown</h2>
        <div className="mt-4 divide-y divide-[#E5E7EB]">
          {data.plans.map((plan) => {
            const count = activeSubs.filter((s) => s.plan_id === plan.id).length;
            return (
              <div key={plan.id} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium text-[#111827]">{plan.name}</span>
                <span className="text-[#64748B]">{count} active subscribers</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
