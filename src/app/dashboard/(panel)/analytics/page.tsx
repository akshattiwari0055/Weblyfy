import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOrganisationAnalytics } from "@/services/analytics-service";
import { formatMoney } from "@/constants/ordering";
import { AnalyticsToolbar } from "@/components/analytics/analytics-toolbar";

export const dynamic = "force-dynamic";

export default async function AnalyticsOverviewPage({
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

  const csvRows = [
    {
      period_days: days,
      gross_sales: data.summary.grossSales.toFixed(2),
      net_sales: data.summary.netSales.toFixed(2),
      total_orders: data.summary.totalOrders,
      avg_order_value: data.summary.averageOrderValue.toFixed(2),
      tax_collected: data.summary.taxCollected.toFixed(2),
      discounts: data.summary.discounts.toFixed(2),
      refunds: data.summary.refunds.toFixed(2),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Business Analytics</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Authoritative metrics computed from live orders, invoices, and payments (last {days} days).
        </p>
      </div>

      <AnalyticsToolbar csvFilename="weblyfy-overview.csv" csvRows={csvRows} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Gross Sales</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{formatMoney(data.summary.grossSales)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Net Sales (Excl. Tax &amp; Refunds)</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{formatMoney(data.summary.netSales)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Total Orders / AOV</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {data.summary.totalOrders} • {formatMoney(data.summary.averageOrderValue)}
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#64748B]">Repeat Customers</p>
          <p className="mt-2 text-2xl font-bold text-[#111827]">
            {data.summary.repeatRate.toFixed(1)}% ({data.summary.uniqueCustomers})
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div>
          <p className="text-xs text-[#64748B]">Tax Collected (GST)</p>
          <p className="mt-1 text-lg font-semibold text-[#111827]">{formatMoney(data.summary.taxCollected)}</p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Discounts Given</p>
          <p className="mt-1 text-lg font-semibold text-[#111827]">{formatMoney(data.summary.discounts)}</p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Refunds Processed</p>
          <p className="mt-1 text-lg font-semibold text-rose-600">{formatMoney(data.summary.refunds)}</p>
        </div>
      </div>
    </div>
  );
}
