import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData, getRecipes } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";
import { RecipeForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function InventoryRecipesPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const [{ recipes, menuItems }, inv] = await Promise.all([
    getRecipes(ctx.activeOrganisation.id),
    getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Recipes &amp; Bill of Materials</h1>
        <p className="mt-1 text-sm text-[#64748B]">Link raw ingredients to menu items to track food cost and enable automated stock deduction.</p>
      </div>
      <RecipeForm menuItems={menuItems} inventoryItems={inv.items} />
      <div className="grid gap-4 md:grid-cols-2">
        {recipes.length === 0 ? (
          <div className="col-span-full rounded-xl border border-[#E5E7EB] bg-white p-8 text-center text-sm text-[#64748B]">
            No recipes configured yet.
          </div>
        ) : (
          recipes.map((r) => {
            const sellPrice = Number(r.menu_item?.base_price ?? 0);
            const foodCostPct = sellPrice > 0 ? ((Number(r.estimated_cost) / sellPrice) * 100).toFixed(1) : "—";
            return (
              <div key={r.id} className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#111827]">{r.menu_item?.name ?? "Menu Item"}</h3>
                  <span className="text-xs font-semibold text-[#E62E4D]">
                    Est. Cost: {formatMoney(Number(r.estimated_cost))} ({foodCostPct}%)
                  </span>
                </div>
                <ul className="space-y-1 text-xs text-[#64748B]">
                  {(r.ingredients ?? []).map((ing: { id: string; quantity: number; unit: string; item?: { name: string } | null }) => (
                    <li key={ing.id}>• {ing.item?.name ?? "Ingredient"}: {ing.quantity} {ing.unit}</li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
