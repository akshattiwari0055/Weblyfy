import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Boxes, ClipboardList, PackageX, TrendingDown } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventoryOverviewData } from "@/services/inventory-service";
import { formatMoney } from "@/constants/ordering";

export const dynamic = "force-dynamic";

export default async function InventoryDashboardPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const data = await getInventoryOverviewData(ctx.activeOrganisation.id, ctx.activeOutlet?.id);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Management</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Real-time stock valuation, purchase orders, recipes, and wastage tracking.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/inventory/items/new" className="rounded-lg bg-[#E62E4D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#D12240]">
            Add Item
          </Link>
          <Link href="/dashboard/inventory/purchase-orders/new" className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]">
            New Purchase Order
          </Link>
          <Link href="/dashboard/inventory/recipes" className="rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]">
            Recipes &amp; BOM
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Inventory Value</span>
            <Boxes className="h-4 w-4 text-[#E62E4D]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{formatMoney(data.totalValue)}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Total Items</span>
            <Boxes className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.items.length}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Low Stock</span>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.lowStockItems.length}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Out of Stock</span>
            <PackageX className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{data.outOfStockItems.length}</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>Pending POs / Wastage</span>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-lg font-bold text-[#111827]">
            {data.pendingPOs} POs • {formatMoney(data.wastageToday)}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Items", href: "/dashboard/inventory/items" },
          { label: "Categories", href: "/dashboard/inventory/categories" },
          { label: "Suppliers", href: "/dashboard/inventory/suppliers" },
          { label: "Purchase Orders", href: "/dashboard/inventory/purchase-orders" },
          { label: "Receiving (GRN)", href: "/dashboard/inventory/receiving" },
          { label: "Movements", href: "/dashboard/inventory/stock-movements" },
          { label: "Stock Counts", href: "/dashboard/inventory/stock-counts" },
          { label: "Recipes", href: "/dashboard/inventory/recipes" },
          { label: "Wastage", href: "/dashboard/inventory/wastage" },
          { label: "Transfers", href: "/dashboard/inventory/transfers" },
          { label: "Reports", href: "/dashboard/inventory/reports" },
          { label: "Settings", href: "/dashboard/inventory/settings" },
        ].map((nav) => (
          <Link
            key={nav.href}
            href={nav.href}
            className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-medium text-[#111827] hover:border-[#E62E4D] hover:text-[#E62E4D]"
          >
            <span>{nav.label}</span>
            <ClipboardList className="h-4 w-4 text-[#94A3B8]" />
          </Link>
        ))}
      </div>

      <div className="rounded-xl border border-[#E5E7EB] bg-white">
        <div className="border-b border-[#E5E7EB] px-5 py-4">
          <h2 className="text-base font-semibold text-[#111827]">Recent Stock Movements</h2>
        </div>
        {data.movements.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No stock movements recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Delta</th>
                  <th className="px-5 py-3">New Stock</th>
                  <th className="px-5 py-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {data.movements.slice(0, 12).map((m) => (
                  <tr key={m.id}>
                    <td className="px-5 py-3 font-medium text-[#111827]">{m.item?.name ?? "Item"}</td>
                    <td className="px-5 py-3 capitalize text-[#64748B]">{m.movement_type.replace(/_/g, " ")}</td>
                    <td className="px-5 py-3 font-semibold">{m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta} {m.item?.unit}</td>
                    <td className="px-5 py-3 text-[#111827]">{m.new_stock} {m.item?.unit}</td>
                    <td className="px-5 py-3 text-[#64748B]">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
