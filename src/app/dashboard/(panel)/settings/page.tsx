import type { Metadata } from "next";
import { OrgMembersPanel } from "@/components/owner/org-members-panel";
import { OWNER_ROLES } from "@/constants/roles";
import {
  getOrganisationMembers,
  requireApprovedOrganisation,
} from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Organisation Settings",
};

export default async function OwnerSettingsPage() {
  const ctx = await requireApprovedOrganisation();
  const members = await getOrganisationMembers(ctx.activeOrganisation!.id);

  const canManage =
    ctx.isPlatformAdmin ||
    (ctx.activeMembership !== null &&
      OWNER_ROLES.includes(ctx.activeMembership.role));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Organisation Settings &amp; Members
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View and manage authorised members of {ctx.activeOrganisation?.name}.
        </p>
      </div>

      <OrgMembersPanel members={members} canManage={canManage} />
    </div>
  );
}
