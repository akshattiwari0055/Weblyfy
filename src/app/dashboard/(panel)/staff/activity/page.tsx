import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getOrganisationStaffData,
  requireStaffManagerContext,
} from "@/services/staff-service";

export const metadata: Metadata = {
  title: "Staff Activity",
};

export default async function DashboardStaffActivityPage() {
  const { ctx } = await requireStaffManagerContext();
  if (!ctx.activeOrganisation) return null;

  const data = await getOrganisationStaffData(ctx.activeOrganisation.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/staff">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Staff
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold">Staff Activity Log</h1>
          <p className="text-xs text-muted-foreground">
            Audit trail for invitations, role changes, and leave approvals.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.activityLogs.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  No staff activity logged yet.
                </td>
              </tr>
            ) : (
              data.activityLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-medium capitalize">
                    {log.activity_type.replaceAll("_", " ")}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {log.employee_name ?? "-"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {log.actor_name ?? "System"}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
