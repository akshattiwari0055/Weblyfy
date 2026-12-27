import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerBusinessPageData } from "@/services/business-page-service";
import { BusinessAppearanceClient } from "@/components/lite/business-page-managers";

export const dynamic = "force-dynamic";

export default async function BusinessPageAppearancePage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) redirect("/register/business");

  const data = await getOwnerBusinessPageData(ctx.activeOrganisation.id);
  const org = data.organisation ?? ctx.activeOrganisation;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href="/dashboard/business-page"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Business Page
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          Appearance &amp; Availability
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Customise your logo, cover image, theme colour, WhatsApp shortcut, and live status.
        </p>
      </div>

      <BusinessAppearanceClient
        organisation={org}
        settings={data.settings}
        branding={data.branding}
      />
    </div>
  );
}
