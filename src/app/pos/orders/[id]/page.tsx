import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PosShell } from "@/components/pos/pos-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/constants/ordering";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePosOutletContext } from "@/services/billing-service";

export const metadata: Metadata = {
  title: "POS Order Details",
};

export default async function PosOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ outlet?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } = await requirePosOutletContext(
    sp.outlet
  );
  if (!allowed || !outlet) notFound();

  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "*, table:restaurant_tables(table_number), items:order_items(id, item_name_snapshot, variant_name_snapshot, quantity, line_total)"
    )
    .eq("id", id)
    .eq("outlet_id", outlet.id)
    .maybeSingle();

  if (!order) notFound();

  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Cashier";

  return (
    <PosShell
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-mono">
              #{order.order_number}
            </h1>
            <p className="text-xs text-muted-foreground">
              {order.order_type}
              {order.table?.table_number
                ? ` • Table ${order.table.table_number}`
                : ""}
            </p>
          </div>
          <Badge className="capitalize">{order.status}</Badge>
        </div>

        <div className="divide-y divide-border text-sm">
          {(
            order.items as Array<{
              id: string;
              item_name_snapshot: string;
              variant_name_snapshot: string | null;
              quantity: number;
              line_total: number;
            }>
          ).map((it) => (
            <div key={it.id} className="flex justify-between py-2">
              <span>
                {it.quantity} &times; {it.item_name_snapshot}
                {it.variant_name_snapshot
                  ? ` (${it.variant_name_snapshot})`
                  : ""}
              </span>
              <span className="font-semibold">
                {formatMoney(Number(it.line_total), order.currency)}
              </span>
            </div>
          ))}
        </div>

        <div className="flex justify-between border-t border-border pt-3 font-bold">
          <span>Order Total</span>
          <span>{formatMoney(Number(order.total_amount), order.currency)}</span>
        </div>

        <div className="flex gap-2">
          <Button
            asChild
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href={`/pos/checkout/${order.id}?outlet=${outlet.id}`}>
              Proceed to Checkout
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pos/orders?outlet=${outlet.id}`}>Back to Orders</Link>
          </Button>
        </div>
      </div>
    </PosShell>
  );
}
