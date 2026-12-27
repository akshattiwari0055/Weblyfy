import { redirect } from "next/navigation";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerBusinessPageData } from "@/services/business-page-service";
import { BusinessPageHubClient } from "@/components/lite/business-page-managers";

export const dynamic = "force-dynamic";

export default async function BusinessPageHub() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) redirect("/register/business");

  const data = await getOwnerBusinessPageData(ctx.activeOrganisation.id);
  const org = data.organisation ?? ctx.activeOrganisation;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Public Business Page
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage your shareable digital business card, catalogue, and storefront QR code.
        </p>
      </div>

      <BusinessPageHubClient
        initialSlug={org.slug}
        businessName={org.name}
        isPublished={data.settings?.is_published ?? true}
      />
    </div>
  );
}
