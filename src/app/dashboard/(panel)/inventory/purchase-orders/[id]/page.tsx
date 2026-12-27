import { notFound, redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getPurchaseOrderById } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";
import { GrnReceiveForm, PoActionsBar } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");
  const { id } = await params;

  const data = await getPurchaseOrderById(ctx.activeOrganisation.id, id);
  if (!data) notFound();

  const canReceive = ["approved", "ordered", "partially_received"].includes(data.po.status);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{data.po.po_number}</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Supplier: {data.po.supplier?.name} • Outlet: {data.po.outlet?.name} • Status:{" "}
            <span className="capitalize font-semibold">{data.po.status.replace(/_/g, " ")}</span>
          </p>
        </div>
        <PoActionsBar poId={data.po.id} status={data.po.status} />
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
            <tr>
              <th className="px-5 py-3">Item</th>
              <th className="px-5 py-3">Ordered</th>
              <th className="px-5 py-3">Received</th>
              <th className="px-5 py-3">Unit Price</th>
              <th className="px-5 py-3">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {data.items.map((line) => (
              <tr key={line.id}>
                <td className="px-5 py-3 font-medium text-[#111827]">{line.item?.name ?? "Item"}</td>
                <td className="px-5 py-3">{line.quantity_ordered} {line.item?.unit}</td>
                <td className="px-5 py-3">{line.quantity_received} {line.item?.unit}</td>
                <td className="px-5 py-3">{formatMoney(Number(line.unit_price))}</td>
                <td className="px-5 py-3 font-semibold">{formatMoney(Number(line.line_total))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canReceive && <GrnReceiveForm poId={data.po.id} items={data.items} />}
    </div>
  );
}
