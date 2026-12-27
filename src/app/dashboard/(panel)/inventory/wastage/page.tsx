import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData, getWastageLogs } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";
import { WastageForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function InventoryWastagePage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const [logs, inv] = await Promise.all([
    getWastageLogs(ctx.activeOrganisation.id, ctx.activeOutlet?.id),
    getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Wastage &amp; Spoilage</h1>
        <p className="mt-1 text-sm text-[#64748B]">Log spoiled, expired, or damaged stock with automatic ledger deduction.</p>
      </div>
      <WastageForm outlets={ctx.outlets} items={inv.items} />
      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No wastage logs recorded.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Item</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Qty</th>
                <th className="px-5 py-3">Est. Loss</th>
                <th className="px-5 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {logs.map((w) => (
                <tr key={w.id}>
                  <td className="px-5 py-3 font-medium text-[#111827]">{w.item?.name ?? "Item"}</td>
                  <td className="px-5 py-3 capitalize text-[#64748B]">{w.wastage_type.replace(/_/g, " ")}</td>
                  <td className="px-5 py-3">{w.quantity} {w.item?.unit}</td>
                  <td className="px-5 py-3 font-semibold text-rose-600">{formatMoney(Number(w.estimated_loss))}</td>
                  <td className="px-5 py-3 text-[#64748B]">{w.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
