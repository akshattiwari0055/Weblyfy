import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { formatMoney } from "@/constants/ordering";
import { AdminExtendTrialButton } from "@/components/subscriptions/admin-extend-trial-button";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getAdminSaaSBillingData();
  const sub = data.subscriptions.find((s) => s.id === id);

  if (!sub) {
    notFound();
  }

  const orgInvoices = data.invoices.filter((i) => i.subscription_id === sub.id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/subscriptions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Subscriptions
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          {sub.organisation_name} — {sub.plan_name}
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Subscription ID: <span className="font-mono text-xs">{sub.id}</span>
        </p>
      </div>

      <div className="grid gap-4 rounded-xl border border-[#E5E7EB] bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-[#64748B]">Status</p>
          <p className="mt-1 text-base font-semibold capitalize text-[#111827]">
            {sub.subscription_status.replace(/_/g, " ")}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Billing Interval</p>
          <p className="mt-1 text-base font-semibold capitalize text-[#111827]">
            {sub.billing_interval}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Provider</p>
          <p className="mt-1 text-base font-semibold capitalize text-[#111827]">
            {sub.provider}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Current Period End</p>
          <p className="mt-1 text-base font-semibold text-[#111827]">
            {sub.current_period_end
              ? new Date(sub.current_period_end).toLocaleDateString("en-IN")
              : "—"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div>
          <p className="text-sm font-semibold text-[#111827]">Admin Trial Extension</p>
          <p className="text-xs text-[#64748B]">
            Grant additional trial days to this organisation (logged in subscription events).
          </p>
        </div>
        <div className="flex gap-2">
          <AdminExtendTrialButton subscriptionId={sub.id} days={7} />
          <AdminExtendTrialButton subscriptionId={sub.id} days={14} />
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-5 py-4">
          <h2 className="text-base font-semibold text-[#111827]">Subscription Invoices</h2>
        </div>
        {orgInvoices.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No invoices yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-5 py-3">Issued</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {orgInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-5 py-3 font-medium text-[#111827]">
                      {inv.invoice_number}
                    </td>
                    <td className="px-5 py-3 text-[#64748B]">
                      {new Date(inv.issued_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#111827]">
                      {formatMoney(inv.total_amount)}
                    </td>
                    <td className="px-5 py-3 capitalize text-[#64748B]">
                      {inv.invoice_status}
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
