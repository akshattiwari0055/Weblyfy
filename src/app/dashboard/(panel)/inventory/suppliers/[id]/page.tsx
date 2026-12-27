import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getSupplierById } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function InventorySupplierDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");
  const { id } = await params;

  const data = await getSupplierById(ctx.activeOrganisation.id, id);
  if (!data) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{data.supplier.name}</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {data.supplier.contact_person ?? "No contact"} • {data.supplier.phone ?? "No phone"} • GSTIN: {data.supplier.gstin ?? "—"}
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-5 py-3">
          <h2 className="text-base font-semibold text-[#111827]">Purchase History</h2>
        </div>
        {data.purchaseOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No purchase orders with this supplier yet.</div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {data.purchaseOrders.map((po) => (
              <div key={po.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <Link href={`/dashboard/inventory/purchase-orders/${po.id}`} className="font-semibold text-[#E62E4D] hover:underline">
                    {po.po_number}
                  </Link>
                  <p className="text-xs text-[#64748B] capitalize">{po.status.replace(/_/g, " ")}</p>
                </div>
                <span className="font-semibold text-[#111827]">{formatMoney(Number(po.total_amount))}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
