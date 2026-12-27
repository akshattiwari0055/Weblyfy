import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerSubscriptionData } from "@/services/subscription-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

const INVOICE_BADGE: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700",
  open: "bg-amber-50 text-amber-700",
  draft: "bg-slate-100 text-slate-700",
  void: "bg-rose-50 text-rose-700",
  uncollectible: "bg-rose-50 text-rose-700",
};

export default async function OwnerSubscriptionInvoicesPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) {
    redirect("/onboarding/restaurant");
  }

  const data = await getOwnerSubscriptionData(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href="/dashboard/subscription"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Subscription
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          Subscription Invoices
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Tax invoices for your Weblyfy platform subscription.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        {data.invoices.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <FileText className="h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-medium text-[#111827]">No SaaS invoices yet</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Invoices appear here once you subscribe or renew a paid plan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Subtotal</th>
                  <th className="px-5 py-3">Tax (GST)</th>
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
                    <td className="px-5 py-3 text-[#64748B]">{inv.plan_name_snapshot}</td>
                    <td className="px-5 py-3 text-[#64748B]">
                      {new Date(inv.issued_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-5 py-3 text-[#111827]">{formatMoney(inv.subtotal)}</td>
                    <td className="px-5 py-3 text-[#64748B]">{formatMoney(inv.tax_amount)}</td>
                    <td className="px-5 py-3 font-semibold text-[#111827]">
                      {formatMoney(inv.total_amount)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          INVOICE_BADGE[inv.invoice_status] ?? "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {inv.invoice_status}
                      </span>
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
