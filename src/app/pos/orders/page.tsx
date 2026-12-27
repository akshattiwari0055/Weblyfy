import type { Metadata } from "next";
import Link from "next/link";
import { PosShell } from "@/components/pos/pos-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/constants/ordering";
import {
  getPosMenuAndOrdersData,
  requirePosOutletContext,
} from "@/services/billing-service";

export const metadata: Metadata = {
  title: "POS Orders",
};

export default async function PosOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } = await requirePosOutletContext(
    sp.outlet
  );

  if (!allowed || !outlet || !ctx.activeOrganisation) return null;

  const data = await getPosMenuAndOrdersData(
    outlet.id,
    ctx.activeOrganisation.id
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Cashier";

  return (
    <PosShell
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="space-y-4">
        <h1 className="text-xl font-bold">POS Active &amp; Recent Orders</h1>
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Type / Table</th>
                <th className="px-4 py-3">Kitchen Status</th>
                <th className="px-4 py-3">Billing Status</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.activeOrders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono font-bold">
                    <Link
                      href={`/pos/orders/${o.id}?outlet=${outlet.id}`}
                      className="hover:text-[#E62E4D]"
                    >
                      #{o.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {o.order_type.replace("_", " ")}
                    {o.table_number ? ` • Table ${o.table_number}` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize">
                      {o.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {o.invoice_status ? o.invoice_status.replace("_", " ") : "Unbilled"}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {formatMoney(o.total_amount, o.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      asChild
                      size="sm"
                      className="h-7 bg-[#E62E4D] text-white hover:bg-[#D12240] text-xs"
                    >
                      <Link href={`/pos/checkout/${o.id}?outlet=${outlet.id}`}>
                        {o.invoice_status === "paid" ? "View Bill" : "Checkout"}
                      </Link>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PosShell>
  );
}
