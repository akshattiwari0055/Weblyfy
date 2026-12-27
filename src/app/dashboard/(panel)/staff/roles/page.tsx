import type { Metadata } from "next";
import { RolesPermissionsView } from "@/components/staff-mgmt/roles-permissions-view";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Roles & Permissions",
};

export default async function DashboardStaffRolesPage() {
  const { ctx } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);
  return <RolesPermissionsView customRoles={data.customRoles} />;
}
