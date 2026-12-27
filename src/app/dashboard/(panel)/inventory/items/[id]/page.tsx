import { notFound, redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryItemById } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function InventoryItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");
  const { id } = await params;

  const data = await getInventoryItemById(ctx.activeOrganisation.id, id);
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{data.item.name}</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          SKU: {data.item.sku} • Outlet: {data.item.outlet?.name ?? "—"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4 rounded-xl border border-[#E5E7EB] bg-white p-5">
        <div>
          <p className="text-xs text-[#64748B]">Current Stock</p>
          <p className="mt-1 text-xl font-bold text-[#111827]">{data.item.current_stock} {data.item.unit}</p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Average Cost</p>
          <p className="mt-1 text-xl font-bold text-[#111827]">{formatMoney(Number(data.item.average_cost))}</p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Reorder Level</p>
          <p className="mt-1 text-xl font-bold text-[#111827]">{data.item.reorder_level} {data.item.unit}</p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Preferred Supplier</p>
          <p className="mt-1 text-sm font-semibold text-[#111827]">{data.item.supplier?.name ?? "—"}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-5 py-3">
          <h2 className="text-base font-semibold text-[#111827]">Movement Ledger</h2>
        </div>
        {data.movements.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No movements yet.</div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {data.movements.map((m) => (
              <div key={m.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <p className="font-medium capitalize text-[#111827]">{m.movement_type.replace(/_/g, " ")}</p>
                  <p className="text-xs text-[#64748B]">{m.reason}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#111827]">{m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta} {data.item.unit}</p>
                  <p className="text-xs text-[#64748B]">Balance: {m.new_stock}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
