import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { StaffShell } from "@/components/floor/staff-shell";
import { Button } from "@/components/ui/button";
import {
  getLiveFloorData,
  requireFloorStaffContext,
} from "@/services/floor-service";

export const metadata: Metadata = {
  title: "Floor Activity History",
  description: "Audit trail of floor events, assignments, and table transitions.",
};

export default async function StaffFloorHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ outlet?: string }>;
}) {
  const sp = await searchParams;
  const { ctx, allowed, isManager, outlet } =
    await requireFloorStaffContext(sp.outlet);

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-8 space-y-4">
          <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="text-xl font-bold">Access Restricted</h1>
          <Button asChild variant="outline">
            <Link href="/dashboard">Return</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!outlet || !ctx.activeOrganisation) {
    return null;
  }

  const data = await getLiveFloorData(
    outlet.id,
    ctx.activeOrganisation.id,
    outlet.name
  );
  const staffName =
    ctx.profile?.full_name || ctx.email.split("@")[0] || "Staff";

  return (
    <StaffShell
      outlet={outlet}
      outlets={ctx.outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold">Floor Activity History</h1>
          <p className="text-xs text-muted-foreground">
            Recent table status transitions, waiter assignments, and service
            events for {outlet.name}.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Table</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.activities.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-10 text-center text-xs text-muted-foreground"
                  >
                    No floor activity recorded yet.
                  </td>
                </tr>
              ) : (
                data.activities.map((act) => (
                  <tr key={act.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium capitalize">
                      {act.activity_type.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {act.table_number ? `Table ${act.table_number}` : "-"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {act.actor_name ?? "System"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(act.created_at).toLocaleString("en-IN", {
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
    </StaffShell>
  );
}
