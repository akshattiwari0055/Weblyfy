import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getPurchaseOrders } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function PurchaseOrdersPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const orders = await getPurchaseOrders(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Purchase Orders</h1>
          <p className="mt-1 text-sm text-[#64748B]">Track approvals, supplier orders, and receiving status.</p>
        </div>
        <Link href="/dashboard/inventory/purchase-orders/new" className="rounded-lg bg-[#E62E4D] px-4 py-2 text-xs font-semibold text-white">
          New Purchase Order
        </Link>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No purchase orders yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">PO #</th>
                <th className="px-5 py-3">Supplier</th>
                <th className="px-5 py-3">Outlet</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {orders.map((po) => (
                <tr key={po.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3 font-medium text-[#111827]">{po.po_number}</td>
                  <td className="px-5 py-3 text-[#111827]">{po.supplier?.name ?? "—"}</td>
                  <td className="px-5 py-3 text-[#64748B]">{po.outlet?.name ?? "—"}</td>
                  <td className="px-5 py-3 font-semibold text-[#111827]">{formatMoney(Number(po.total_amount))}</td>
                  <td className="px-5 py-3 capitalize text-[#64748B]">{po.status.replace(/_/g, " ")}</td>
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/inventory/purchase-orders/${po.id}`} className="text-xs font-semibold text-[#E62E4D] hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
