import type { Metadata } from "next";
import { StaffOverviewDashboard } from "@/components/staff-mgmt/staff-overview-dashboard";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Staff Management",
};

export default async function DashboardStaffPage() {
  const { ctx } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);

  return (
    <StaffOverviewDashboard
      employees={data.employees}
      invitations={data.invitations}
      shifts={data.shifts}
      attendance={data.attendance}
      leaves={data.leaves}
      outlets={ctx.outlets}
    />
  );
}
