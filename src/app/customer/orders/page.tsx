import type { Metadata } from "next";
import { CustomerShell } from "@/components/customer-portal/customer-shell";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/constants/ordering";
import { requireAuthContext } from "@/lib/auth/session";
import { getCustomerPortalData } from "@/services/engagement-service";

export const metadata: Metadata = {
  title: "My Orders",
};

export default async function CustomerOrdersPage() {
  const ctx = await requireAuthContext();
  const data = await getCustomerPortalData(ctx.userId);
  const name = ctx.profile?.full_name || ctx.email.split("@")[0] || "Guest";

  return (
    <CustomerShell name={name}>
      <div className="space-y-4">
        <h1 className="text-xl font-bold">Order History</h1>
        {!data || data.orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted-foreground">
            No orders found for your account.
          </div>
        ) : (
          <div className="space-y-3">
            {data.orders.map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between rounded-xl border border-border bg-surface p-4 text-sm"
              >
                <div>
                  <p className="font-mono font-bold">#{o.order_number}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.outlet?.name ?? "Restaurant"} •{" "}
                    {new Date(o.created_at).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {formatMoney(Number(o.total_amount), o.currency)}
                  </p>
                  <Badge variant="outline" className="capitalize text-[11px]">
                    {o.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CustomerShell>
  );
}
