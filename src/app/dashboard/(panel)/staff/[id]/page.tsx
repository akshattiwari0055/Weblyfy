import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmployeeProfileView } from "@/components/staff-mgmt/employee-profile-view";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Employee Profile",
};

export default async function DashboardStaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { ctx, isOwner } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) notFound();

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);
  const employee = data.employees.find((e) => e.id === id);
  if (!employee) notFound();

  return (
    <EmployeeProfileView
      employee={employee}
      outlets={ctx.outlets}
      shifts={data.shifts.filter((s) =>
        s.assignees.some((a) => a.employee_profile_id === employee.id)
      )}
      attendance={data.attendance.filter(
        (a) => a.employee_profile_id === employee.id
      )}
      leaves={data.leaves.filter((l) => l.employee_profile_id === employee.id)}
      isOwner={isOwner}
    />
  );
}
