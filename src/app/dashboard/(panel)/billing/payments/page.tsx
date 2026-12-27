import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/constants/ordering";
import {
  getBillingDashboardData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "Payment Transactions",
};

export default async function BillingPaymentsPage() {
  const { ctx, outlet } = await requirePosOutletContext();
  if (!outlet || !ctx.activeOrganisation) return null;

  const data = await getBillingDashboardData(
    outlet.id,
    ctx.activeOrganisation.id
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/billing">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Billing
          </Link>
        </Button>
        <h1 className="text-xl font-bold">
          Payment Transactions ({data.payments.length})
        </h1>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.payments.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  No payment transactions recorded yet.
                </td>
              </tr>
            ) : (
              data.payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono font-semibold">
                    {p.invoice_number}
                  </td>
                  <td className="px-4 py-3 uppercase text-xs font-semibold">
                    {p.payment_method}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">{p.provider}</td>
                  <td className="px-4 py-3 font-mono font-semibold">
                    {formatMoney(p.amount, p.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {p.payment_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
