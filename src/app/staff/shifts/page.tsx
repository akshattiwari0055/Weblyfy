import type { Metadata } from "next";
import { EmployeePortalShell } from "@/components/staff-portal/employee-portal-shell";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { hasPermission, requireAuthContext } from "@/lib/auth/session";
import { getMyEmployeePortalData } from "@/services/staff-service";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "My Shifts",
};

export default async function StaffShiftsPage() {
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
        <h1 className="text-xl font-bold">My Shifts</h1>
        {data.myShifts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted-foreground">
            No shifts assigned to you yet.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {data.myShifts.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-border bg-surface p-4 space-y-1.5 text-sm"
              >
                <div className="flex justify-between">
                  <span className="font-bold">{s.shift_name}</span>
                  <Badge variant="outline" className="capitalize">
                    {s.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {s.outlet_name} • {s.department}
                </p>
                <p className="text-xs">
                  {new Date(s.start_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  →{" "}
                  {new Date(s.end_at).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </EmployeePortalShell>
  );
}
