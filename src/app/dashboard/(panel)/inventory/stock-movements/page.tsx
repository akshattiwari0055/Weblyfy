import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData } from "@/services/inventory-service";
import { StockAdjustmentForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function StockMovementsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const data = await getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Stock Movements</h1>
        <p className="mt-1 text-sm text-[#64748B]">Immutable ledger of every inventory addition, consumption, wastage, and transfer.</p>
      </div>
      <StockAdjustmentForm outlets={ctx.outlets} items={data.items} />
      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {data.movements.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No movements logged yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Item</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Prev</th>
                <th className="px-5 py-3">Delta</th>
                <th className="px-5 py-3">New</th>
                <th className="px-5 py-3">Reason</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3 font-medium text-[#111827]">{m.item?.name ?? "Item"}</td>
                  <td className="px-5 py-3 capitalize text-[#64748B]">{m.movement_type.replace(/_/g, " ")}</td>
                  <td className="px-5 py-3 text-[#64748B]">{m.previous_stock}</td>
                  <td className="px-5 py-3 font-semibold">{m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}</td>
                  <td className="px-5 py-3 text-[#111827]">{m.new_stock}</td>
                  <td className="px-5 py-3 text-[#64748B]">{m.reason}</td>
                  <td className="px-5 py-3 text-xs text-[#64748B]">{new Date(m.created_at).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
