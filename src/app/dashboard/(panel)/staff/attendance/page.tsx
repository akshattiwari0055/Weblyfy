import type { Metadata } from "next";
import { AttendanceManagementView } from "@/components/staff-mgmt/attendance-management-view";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Attendance Management",
};

export default async function DashboardStaffAttendancePage() {
  const { ctx } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);
  return <AttendanceManagementView attendance={data.attendance} />;
}
