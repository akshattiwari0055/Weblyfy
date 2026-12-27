import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData, getInventorySuppliers } from "@/services/inventory-service";
import { PurchaseOrderForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function NewPurchaseOrderPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const [suppliers, overview] = await Promise.all([
    getInventorySuppliers(ctx.activeOrganisation.id),
    getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Create Purchase Order</h1>
        <p className="mt-1 text-sm text-[#64748B]">Submit a restock order for manager approval.</p>
      </div>
      <PurchaseOrderForm outlets={ctx.outlets} suppliers={suppliers} items={overview.items} />
    </div>
  );
}
