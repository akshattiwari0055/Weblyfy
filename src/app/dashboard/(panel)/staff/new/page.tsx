import type { Metadata } from "next";
import { AddEmployeeWizard } from "@/components/staff-mgmt/add-employee-wizard";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Add Employee",
};

export default async function DashboardStaffNewPage() {
  const { ctx, isOwner } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);

  return (
    <AddEmployeeWizard
      outlets={ctx.outlets}
      existingEmployees={data.employees}
      isOwner={isOwner}
    />
  );
}
