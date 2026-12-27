import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Bell, LayoutGrid, Users } from "lucide-react";
import { DERIVED_TABLE_META } from "@/constants/floor";
import { requireAuthContext } from "@/lib/auth/session";
import { getLiveFloorData } from "@/services/floor-service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Floor Overview",
  description: "Owner floor operations overview and waiter workload.",
};

export default async function OwnerFloorOverviewPage() {
  const ctx = await requireAuthContext();
  const outlet = ctx.activeOutlet ?? ctx.outlets[0] ?? null;

  if (!outlet || !ctx.activeOrganisation) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center space-y-3">
        <h1 className="text-lg font-semibold">No Outlet Selected</h1>
        <Button asChild className="bg-[#E62E4D] text-white">
          <Link href="/dashboard/outlets/new">Create Outlet</Link>
        </Button>
      </div>
    );
  }

  const data = await getLiveFloorData(
    outlet.id,
    ctx.activeOrganisation.id,
    outlet.name
  );

  const pendingRequests = data.requests.filter((r) => r.status === "pending");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Floor Overview</h1>
          <p className="text-sm text-muted-foreground">
            Live occupancy, waiter workload, and service metrics for {outlet.name}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/floor/sections">Manage Sections</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/floor/settings">Floor Settings</Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href={`/staff/floor?outlet=${outlet.id}`}>
              Open Live Staff Floor
              <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Total Active Tables</p>
          <p className="mt-1 text-2xl font-bold font-mono">{data.tables.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Occupied / Bill Req</p>
          <p className="mt-1 text-2xl font-bold font-mono text-sky-600">
            {
              data.tables.filter(
                (t) =>
                  t.display_state === "occupied" ||
                  t.display_state === "bill_requested"
              ).length
            }
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Floor Sections</p>
          <p className="mt-1 text-2xl font-bold font-mono">
            {data.sections.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted-foreground">Pending Service Calls</p>
          <p className="mt-1 text-2xl font-bold font-mono text-[#E62E4D]">
            {pendingRequests.length}
          </p>
        </div>
      </div>

      {/* Waiter Workload */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#E62E4D]" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Staff Workload
          </h2>
        </div>
        {data.staff.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No floor staff members found in this organisation.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Staff Member</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2 pr-4">Assigned Tables</th>
                  <th className="py-2 pr-4">Active Requests</th>
                  <th className="py-2 pr-4">Completed Requests</th>
                  <th className="py-2">Avg Handling</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.staff.map((s) => (
                  <tr key={s.user_id}>
                    <td className="py-2.5 pr-4 font-medium">{s.full_name}</td>
                    <td className="py-2.5 pr-4 text-xs capitalize text-muted-foreground">
                      {s.role.replace("_", " ")}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.assigned_table_count}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.active_request_count}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {s.completed_request_count}
                    </td>
                    <td className="py-2.5 font-mono text-xs">
                      {s.avg_handling_minutes !== null
                        ? `${s.avg_handling_minutes}m`
                        : "Insufficient data"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Table Snapshot */}
      <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Table Snapshot
            </h2>
          </div>
          <Link
            href={`/staff/requests?outlet=${outlet.id}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#E62E4D] hover:underline"
          >
            <Bell className="h-3.5 w-3.5" />
            Service Queue
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.tables.map((t) => {
            const meta = DERIVED_TABLE_META[t.display_state];
            return (
              <Link
                key={t.id}
                href={`/staff/tables/${t.id}?outlet=${outlet.id}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted/40"
              >
                <span className="font-mono font-bold">{t.table_number}</span>
                <Badge variant="outline" className={meta.badgeClass}>
                  {meta.label}
                </Badge>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
