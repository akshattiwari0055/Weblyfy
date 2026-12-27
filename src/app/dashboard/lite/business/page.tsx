import { Store } from "lucide-react";
import { LITE_BUSINESS_TYPES, INTERACTION_MODE_OPTIONS } from "@/constants/lite";
import { requireLiteDashboardContext } from "@/services/lite-service";

export const dynamic = "force-dynamic";

export default async function LiteBusinessProfilePage() {
  const ctx = await requireLiteDashboardContext();
  const org = ctx.activeOrganisation!;
  const typeLabel =
    LITE_BUSINESS_TYPES.find((t) => t.value === org.business_type)?.label ??
    org.business_type;
  const interactionLabel =
    INTERACTION_MODE_OPTIONS.find((m) => m.value === org.interaction_mode)?.label ??
    org.interaction_mode;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#FFF1F3] p-2.5 text-[#E62E4D]">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#111827]">{org.name}</h1>
            <p className="text-xs text-[#64748B]">{typeLabel} • {interactionLabel}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 border-t border-[#E5E7EB] pt-4 text-sm">
          <div>
            <p className="text-xs text-[#64748B]">Phone</p>
            <p className="font-medium text-[#111827]">{org.phone ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Email</p>
            <p className="font-medium text-[#111827]">{org.email ?? "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-[#64748B]">Address</p>
            <p className="font-medium text-[#111827]">
              {[org.full_address, org.city, org.postal_code].filter(Boolean).join(", ") || "—"}
            </p>
          </div>
          {org.description && (
            <div className="sm:col-span-2">
              <p className="text-xs text-[#64748B]">Description</p>
              <p className="text-[#111827]">{org.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
