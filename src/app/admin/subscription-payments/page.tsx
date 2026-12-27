import { Receipt } from "lucide-react";
import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionPaymentsPage() {
  const data = await getAdminSaaSBillingData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Subscription Payments
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Gateway payment transactions for Weblyfy SaaS subscriptions.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {data.payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Receipt className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">No payments recorded yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Organisation</th>
                  <th className="px-5 py-3">Provider</th>
                  <th className="px-5 py-3">Payment ID</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {data.payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3 font-medium text-[#111827]">
                      {p.organisation_name}
                    </td>
                    <td className="px-5 py-3 capitalize text-[#64748B]">{p.provider}</td>
                    <td className="px-5 py-3 font-mono text-xs text-[#64748B]">
                      {p.provider_payment_id ?? "—"}
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#111827]">
                      {formatMoney(p.amount)}
                    </td>
                    <td className="px-5 py-3 capitalize text-[#64748B]">
                      {p.payment_status}
                    </td>
                    <td className="px-5 py-3 text-[#64748B]">
                      {new Date(p.created_at).toLocaleDateString("en-IN")}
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
