import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventorySuppliers } from "@/services/inventory-service";
import { SupplierForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function InventorySuppliersPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const suppliers = await getInventorySuppliers(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Suppliers</h1>
        <p className="mt-1 text-sm text-[#64748B]">Manage vendors, GSTINs, and payment terms.</p>
      </div>
      <SupplierForm />
      <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-x-auto">
        {suppliers.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">No suppliers added yet.</div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3">GSTIN</th>
                <th className="px-5 py-3">Terms</th>
                <th className="px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-medium text-[#111827]">{s.name}</td>
                  <td className="px-5 py-3 text-[#64748B]">{s.contact_person ?? "—"} {s.phone ? `(${s.phone})` : ""}</td>
                  <td className="px-5 py-3 font-mono text-xs text-[#64748B]">{s.gstin ?? "—"}</td>
                  <td className="px-5 py-3 text-[#64748B]">{s.payment_terms}</td>
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/inventory/suppliers/${s.id}`} className="text-xs font-semibold text-[#E62E4D] hover:underline">
                      View Profile
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
