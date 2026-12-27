import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuthContext } from "@/lib/auth/session";
import { getOwnerBusinessPageData } from "@/services/business-page-service";
import { BusinessQrPosterClient } from "@/components/lite/business-page-managers";

export const dynamic = "force-dynamic";

export default async function BusinessPageQrPage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) redirect("/register/business");

  const data = await getOwnerBusinessPageData(ctx.activeOrganisation.id);
  const org = data.organisation ?? ctx.activeOrganisation;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="print:hidden">
        <Link
          href="/dashboard/business-page"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] hover:text-[#111827]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Business Page
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827]">
          QR Code &amp; Printable Shop Posters
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Download PNG or SVG QR codes, or print an A4 poster for your shop counter.
        </p>
      </div>

      <BusinessQrPosterClient
        businessName={org.name}
        slug={org.slug}
        phone={org.phone ?? null}
        address={[org.full_address, org.city].filter(Boolean).join(", ") || null}
        logoUrl={data.branding?.logo_url ?? org.logo_url ?? null}
        initialTemplate={data.qrToken?.poster_template ?? "branded"}
      />
    </div>
  );
}
