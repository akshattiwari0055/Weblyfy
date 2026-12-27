import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getPurchaseOrders } from "@/services/inventory-service";

export const dynamic = "force-dynamic";

export default async function InventoryReceivingPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const orders = (await getPurchaseOrders(ctx.activeOrganisation.id, ctx.activeOutlet?.id)).filter((o) =>
    ["approved", "ordered", "partially_received"].includes(o.status)
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Goods Received Notes (GRN)</h1>
        <p className="mt-1 text-sm text-[#64748B]">Select an approved or ordered PO to record incoming stock.</p>
      </div>
      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No purchase orders awaiting receiving.</div>
        ) : (
          orders.map((po) => (
            <div key={po.id} className="flex items-center justify-between px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-[#111827]">{po.po_number} — {po.supplier?.name}</p>
                <p className="text-xs text-[#64748B] capitalize">{po.outlet?.name} • {po.status.replace(/_/g, " ")}</p>
              </div>
              <Link href={`/dashboard/inventory/purchase-orders/${po.id}`} className="rounded-lg bg-[#E62E4D] px-3 py-1.5 text-xs font-semibold text-white">
                Receive Stock
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
