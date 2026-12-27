import type { Metadata } from "next";
import { EmployeeLeaveView } from "@/components/staff-portal/employee-leave-view";
import { EmployeePortalShell } from "@/components/staff-portal/employee-portal-shell";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { getMyEmployeePortalData } from "@/services/staff-service";

export const metadata: Metadata = {
  title: "My Leave Requests",
};

export default async function StaffLeavePage() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getMyEmployeePortalData(
    ctx.userId,
    ctx.activeOrganisation.id
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Staff";

  return (
    <EmployeePortalShell
      staffName={staffName}
      canAccessFloor={hasPermission(
        ctx.activeRole,
        "operations:tables",
        ctx.isPlatformAdmin
      )}
      canAccessKitchen={hasPermission(
        ctx.activeRole,
        "operations:kitchen",
        ctx.isPlatformAdmin
      )}
      canAccessDashboard={
        ctx.isPlatformAdmin ||
        Boolean(
          ctx.activeMembership &&
            MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
        )
      }
    >
      <EmployeeLeaveView myLeaves={data.myLeaves} />
    </EmployeePortalShell>
  );
}
