import type { Metadata } from "next";
import { LeaveManagementView } from "@/components/staff-mgmt/leave-management-view";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Leave Management",
};

export default async function DashboardStaffLeavesPage() {
  const { ctx } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);
  return <LeaveManagementView leaves={data.leaves} />;
}
