import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData, getStockTransfers } from "@/services/inventory-service";
import { TransferForm, TransferStatusButton } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function InventoryTransfersPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const [transfers, inv] = await Promise.all([
    getStockTransfers(ctx.activeOrganisation.id),
    getInventoryOverviewData(ctx.activeOrganisation.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Outlet Stock Transfers</h1>
        <p className="mt-1 text-sm text-[#64748B]">Move stock safely between outlets using atomic dispatch &amp; receive movements.</p>
      </div>
      <TransferForm outlets={ctx.outlets} items={inv.items} />
      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {transfers.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No stock transfers yet.</div>
        ) : (
          transfers.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-[#111827]">
                  {t.transfer_number}: {t.source?.name} → {t.destination?.name}
                </p>
                <p className="text-xs text-[#64748B] capitalize">Status: {t.status}</p>
              </div>
              <TransferStatusButton transferId={t.id} status={t.status} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
