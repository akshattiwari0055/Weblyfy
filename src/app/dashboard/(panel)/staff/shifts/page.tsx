import type { Metadata } from "next";
import { ShiftManagementView } from "@/components/staff-mgmt/shift-management-view";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Shift Management",
};

export default async function DashboardStaffShiftsPage() {
  const { ctx } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);
  return (
    <ShiftManagementView
      outlets={ctx.outlets}
      employees={data.employees}
      shifts={data.shifts}
    />
  );
}
