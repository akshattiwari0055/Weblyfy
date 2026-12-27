import type { Metadata } from "next";
import { EmployeePortalShell } from "@/components/staff-portal/employee-portal-shell";
import { MANAGEMENT_ROLES, ROLE_LABELS } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { getMyEmployeePortalData } from "@/services/staff-service";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "My Profile",
};

export default async function StaffProfilePage() {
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
      <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{staffName}</h1>
            <p className="text-xs text-muted-foreground">{ctx.email}</p>
          </div>
          <Badge variant="outline">
            {ctx.activeRole ? ROLE_LABELS[ctx.activeRole] : "Staff"}
          </Badge>
        </div>

        {data.employee ? (
          <div className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
            <p>
              <strong>Employee ID:</strong> {data.employee.employee_code}
            </p>
            <p>
              <strong>Job Title:</strong> {data.employee.job_title}
            </p>
            <p>
              <strong>Department:</strong> {data.employee.department}
            </p>
            <p>
              <strong>Joined:</strong> {data.employee.joining_date}
            </p>
            <p className="sm:col-span-2">
              <strong>Assigned Outlets:</strong>{" "}
              {data.employee.outlets.map((o) => o.outlet_name).join(", ") ||
                "-"}
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Your organisation profile is linked via your active membership.
          </p>
        )}
      </div>
    </EmployeePortalShell>
  );
}
