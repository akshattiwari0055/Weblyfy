import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryCategories, getInventorySuppliers } from "@/services/inventory-service";
import { InventoryItemForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function NewInventoryItemPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const [categories, suppliers] = await Promise.all([
    getInventoryCategories(ctx.activeOrganisation.id),
    getInventorySuppliers(ctx.activeOrganisation.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">New Inventory Item</h1>
        <p className="mt-1 text-sm text-[#64748B]">Add an ingredient or supply item to your outlet.</p>
      </div>
      <InventoryItemForm outlets={ctx.outlets} categories={categories} suppliers={suppliers} />
    </div>
  );
}
