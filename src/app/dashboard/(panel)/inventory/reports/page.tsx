import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function InventoryReportsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const data = await getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Valuation &amp; Reorder Report</h1>
        <p className="mt-1 text-sm text-[#64748B]">Live stock value and items below reorder threshold.</p>
      </div>
      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
            <tr>
              <th className="px-5 py-3">Item</th>
              <th className="px-5 py-3">Current Stock</th>
              <th className="px-5 py-3">Reorder Level</th>
              <th className="px-5 py-3">Total Valuation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {data.items.map((i) => (
              <tr key={i.id}>
                <td className="px-5 py-3 font-medium text-[#111827]">{i.name}</td>
                <td className="px-5 py-3">{i.current_stock} {i.unit}</td>
                <td className="px-5 py-3 text-[#64748B]">{i.reorder_level} {i.unit}</td>
                <td className="px-5 py-3 font-semibold">{formatMoney(Number(i.current_stock) * Number(i.average_cost || i.purchase_price || 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
