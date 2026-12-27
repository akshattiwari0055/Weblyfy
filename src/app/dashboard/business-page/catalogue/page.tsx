import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerBusinessPageData } from "@/services/business-page-service";
import { BusinessCatalogueClient } from "@/components/lite/business-page-managers";

export const dynamic = "force-dynamic";

export default async function BusinessPageCataloguePage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) redirect("/register/business");

  const data = await getOwnerBusinessPageData(ctx.activeOrganisation.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          href="/dashboard/business-page"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Business Page
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          Products &amp; Services Catalogue
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Add categories, items, prices, and mark featured or sold-out items.
        </p>
      </div>

      <BusinessCatalogueClient
        categories={data.categories}
        items={data.items}
        featuredIds={(data.settings?.featured_item_ids as string[] | null) ?? []}
      />
    </div>
  );
}
