import type { Metadata } from "next";
import { EmployeePortalShell } from "@/components/staff-portal/employee-portal-shell";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { getMyEmployeePortalData } from "@/services/staff-service";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "My Attendance",
};

export default async function StaffAttendancePage() {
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
      <div className="space-y-4">
        <h1 className="text-xl font-bold">My Attendance History</h1>
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Outlet</th>
                <th className="px-4 py-3">Check In</th>
                <th className="px-4 py-3">Check Out</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.myAttendance.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-xs text-muted-foreground"
                  >
                    No attendance records yet.
                  </td>
                </tr>
              ) : (
                data.myAttendance.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-mono text-xs">
                      {a.work_date}
                    </td>
                    <td className="px-4 py-3 text-xs">{a.outlet_name}</td>
                    <td className="px-4 py-3 text-xs">
                      {a.check_in_at
                        ? new Date(a.check_in_at).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {a.check_out_at
                        ? new Date(a.check_out_at).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Active"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className="capitalize text-xs">
                        {a.attendance_status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </EmployeePortalShell>
  );
}
