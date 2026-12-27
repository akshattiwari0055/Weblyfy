import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getInventorySettings } from "@/services/inventory-service";
import { InventorySettingsForm } from "@/components/inventory/inventory-forms";

export const dynamic = "force-dynamic";

export default async function InventorySettingsPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation?.id) redirect("/onboarding/restaurant");

  const settings = await getInventorySettings(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Inventory Settings</h1>
        <p className="mt-1 text-sm text-[#64748B]">Configure recipe stock deduction policy, wastage approval thresholds, and expiry alerts.</p>
      </div>
      <InventorySettingsForm settings={settings} />
    </div>
  );
}
