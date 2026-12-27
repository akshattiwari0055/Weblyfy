import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function InventoryItemsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const data = await getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Items</h1>
          <p className="mt-1 text-sm text-[#64748B]">All raw ingredients and supplies across outlets.</p>
        </div>
        <Link href="/dashboard/inventory/items/new" className="rounded-lg bg-[#E62E4D] px-4 py-2 text-xs font-semibold text-white">
          Add Item
        </Link>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {data.items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#64748B]">No inventory items yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Item</th>
                <th className="px-5 py-3">SKU</th>
                <th className="px-5 py-3">Outlet</th>
                <th className="px-5 py-3">Stock</th>
                <th className="px-5 py-3">Avg Cost</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.items.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3 font-medium text-[#111827]">{item.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-[#64748B]">{item.sku}</td>
                  <td className="px-5 py-3 text-[#64748B]">{item.outlet?.name ?? "—"}</td>
                  <td className="px-5 py-3 font-semibold text-[#111827]">{item.current_stock} {item.unit}</td>
                  <td className="px-5 py-3 text-[#64748B]">{formatMoney(Number(item.average_cost))}</td>
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/inventory/items/${item.id}`} className="text-xs font-semibold text-[#E62E4D] hover:underline">
                      View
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
