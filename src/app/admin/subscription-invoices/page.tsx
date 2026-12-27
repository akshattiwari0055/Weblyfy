import { FileText } from "lucide-react";
import { getAdminSaaSBillingData } from "@/services/subscription-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionInvoicesPage() {
  const data = await getAdminSaaSBillingData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          SaaS Subscription Invoices
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          All platform subscription invoices issued to Weblyfy restaurant &amp; hotel tenants.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {data.invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <FileText className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">No SaaS invoices yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-5 py-3">Organisation</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">GST</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {data.invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3 font-medium text-[#111827]">
                      {inv.invoice_number}
                    </td>
                    <td className="px-5 py-3 text-[#111827]">{inv.organisation_name}</td>
                    <td className="px-5 py-3 text-[#64748B]">{inv.plan_name_snapshot}</td>
                    <td className="px-5 py-3 text-[#64748B]">{formatMoney(inv.tax_amount)}</td>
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
