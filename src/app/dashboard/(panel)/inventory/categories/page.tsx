import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryCategories } from "@/services/inventory-service";
import { CategoryForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function InventoryCategoriesPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const categories = await getInventoryCategories(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Categories</h1>
        <p className="mt-1 text-sm text-[#64748B]">Group raw materials, dairy, beverages, and packaging.</p>
      </div>
      <CategoryForm />
      <div className="rounded-xl border border-[#E5E7EB] bg-white divide-y divide-[#E5E7EB]">
        {categories.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No categories yet.</div>
        ) : (
          categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-5 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[#111827]">{c.name}</p>
                {c.description && <p className="text-xs text-[#64748B]">{c.description}</p>}
              </div>
              <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">Active</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
