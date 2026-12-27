import type { Metadata } from "next";
import { BusinessProfileForm } from "@/components/owner/business-profile-form";
import {
  getBusinessProfileData,
  requireApprovedOrganisation,
} from "@/services/owner-service";

export const metadata: Metadata = {
  title: "My Business",
};

export default async function BusinessProfilePage() {
  const ctx = await requireApprovedOrganisation();
  const { organisation, branding } = await getBusinessProfileData(
    ctx.activeOrganisation!.id
  );

  const org = organisation ?? ctx.activeOrganisation!;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Business Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage organisation-level details, branding, address, and compliance
          identifiers for {org.name}.
        </p>
      </div>

      <BusinessProfileForm organisation={org} branding={branding} />
    </div>
  );
}
