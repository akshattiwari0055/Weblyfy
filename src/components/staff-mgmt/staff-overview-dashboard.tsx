"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  Grid2X2,
  List,
  Plus,
  Search,
  Shield,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ROLE_LABELS } from "@/constants/roles";
import {
  DEPARTMENT_OPTIONS,
  type EmployeeProfileRow,
  type StaffAttendanceRow,
  type StaffInvitationRow,
  type StaffLeaveRow,
  type StaffShiftRow,
} from "@/constants/staff";
import { cn } from "@/lib/utils/cn";
import { revokeStaffInvitationAction } from "@/services/staff-actions";
import type { RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface StaffOverviewDashboardProps {
  employees: EmployeeProfileRow[];
  invitations: StaffInvitationRow[];
  shifts: StaffShiftRow[];
  attendance: StaffAttendanceRow[];
  leaves: StaffLeaveRow[];
  outlets: RestaurantOutlet[];
}

export function StaffOverviewDashboard({
  employees,
  invitations,
  shifts,
  attendance,
  leaves,
  outlets,
}: StaffOverviewDashboardProps) {
  const router = useRouter();
  const [view, setView] = React.useState<"table" | "grid">("table");
  const [search, setSearch] = React.useState("");
  const [outletFilter, setOutletFilter] = React.useState("all");
  const [deptFilter, setDeptFilter] = React.useState("all");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 10;

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayAtt = attendance.filter((a) => a.work_date === todayStr);
  const workingNow = todayAtt.filter((a) => a.check_in_at && !a.check_out_at);
  const pendingLeaves = leaves.filter((l) => l.status === "pending");
  const pendingInvites = invitations.filter((i) => i.status === "pending");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (
        outletFilter !== "all" &&
        !e.outlets.some((o) => o.outlet_id === outletFilter)
      ) {
        return false;
      }
      if (deptFilter !== "all" && e.department !== deptFilter) return false;
      if (roleFilter !== "all" && e.primary_role !== roleFilter) return false;
      if (statusFilter !== "all" && e.employment_status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${e.full_name} ${e.email} ${e.employee_code} ${e.job_title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deptFilter, employees, outletFilter, roleFilter, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function handleRevokeInvite(id: string) {
    const res = await revokeStaffInvitationAction(id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Invitation revoked.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Staff Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage employees, roles, shifts, attendance, and leave requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/staff/roles">
              <Shield className="mr-1.5 h-3.5 w-3.5" />
              Roles
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/staff/shifts">
              <Calendar className="mr-1.5 h-3.5 w-3.5" />
              Shifts
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/staff/attendance">
              <Clock className="mr-1.5 h-3.5 w-3.5" />
              Attendance
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/staff/leaves">Leaves</Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Link href="/dashboard/staff/new">
              <Plus className="mr-1.5 h-4 w-4" />
              Add Employee
            </Link>
          </Button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Total Employees", value: employees.length },
          {
            label: "Active Employees",
            value: employees.filter((e) => e.employment_status === "active")
              .length,
          },
          { label: "Currently Working", value: workingNow.length },
          {
            label: "On Leave",
            value: employees.filter((e) => e.employment_status === "on_leave")
              .length,
          },
          {
            label: "Absent Today",
            value: todayAtt.filter((a) => a.attendance_status === "absent")
              .length,
          },
          { label: "Pending Leaves", value: pendingLeaves.length },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-border bg-surface p-4"
          >
            <p className="text-xs text-muted-foreground">{kpi.label}</p>
            <p className="mt-1 text-2xl font-bold font-mono">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Directory Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, email..."
              className="h-8 pl-8 text-xs"
            />
          </div>

          <select
            value={outletFilter}
            onChange={(e) => {
              setOutletFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
          >
            <option value="all">All Outlets</option>
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
          >
            <option value="all">All Departments</option>
            {DEPARTMENT_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
          >
            <option value="all">All Roles</option>
            <option value="restaurant_manager">Restaurant Manager</option>
            <option value="waiter">Waiter</option>
            <option value="kitchen_staff">Kitchen Staff</option>
            <option value="cashier">Cashier</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="invited">Invited</option>
            <option value="on_leave">On Leave</option>
            <option value="suspended">Suspended</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-border p-0.5">
          <button
            type="button"
            onClick={() => setView("table")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs",
              view === "table" && "bg-muted font-semibold"
            )}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setView("grid")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs",
              view === "grid" && "bg-muted font-semibold"
            )}
          >
            <Grid2X2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Staff Directory */}
      {paged.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center space-y-3">
          <Users className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium">No employees found</p>
          <Button asChild size="sm" className="bg-[#E62E4D] text-white">
            <Link href="/dashboard/staff/new">Invite First Employee</Link>
          </Button>
        </div>
      ) : view === "table" ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Job Title</th>
                <th className="px-4 py-3">Outlets</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paged.map((emp) => (
                <tr key={emp.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/staff/${emp.id}`}
                      className="font-semibold hover:text-[#E62E4D]"
                    >
                      {emp.full_name}
                    </Link>
                    <p className="text-xs text-muted-foreground">{emp.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {emp.employee_code}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p>{emp.job_title}</p>
                    <p className="text-muted-foreground">{emp.department}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {emp.outlets.map((o) => o.outlet_name).join(", ") || "-"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {emp.primary_role ? ROLE_LABELS[emp.primary_role] : "-"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {emp.employment_status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {emp.joining_date}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paged.map((emp) => (
            <Link
              key={emp.id}
              href={`/dashboard/staff/${emp.id}`}
              className="rounded-xl border border-border bg-surface p-4 space-y-2 hover:border-[#E62E4D]/50"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">{emp.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {emp.job_title} • {emp.employee_code}
                  </p>
                </div>
                <Badge variant="outline" className="capitalize text-[11px]">
                  {emp.employment_status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {emp.outlets.map((o) => o.outlet_name).join(", ") ||
                  "Unassigned"}
              </p>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Bottom Operational Panels */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Today&apos;s Attendance ({todayAtt.length})
          </h2>
          {todayAtt.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No check-ins recorded today yet.
            </p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {todayAtt.slice(0, 6).map((a) => (
                <div key={a.id} className="flex justify-between">
                  <span>{a.employee_name}</span>
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {a.attendance_status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Upcoming Shifts ({shifts.filter((s) => s.status === "scheduled").length})
          </h2>
          {shifts.length === 0 ? (
            <p className="text-xs text-muted-foreground">No shifts scheduled.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {shifts
                .filter((s) => s.status === "scheduled")
                .slice(0, 5)
                .map((s) => (
                  <div key={s.id} className="flex justify-between">
                    <span className="truncate font-medium">
                      {s.shift_name} ({s.outlet_name})
                    </span>
                    <span className="text-muted-foreground">
                      {s.assignees.length} staff
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Pending Invitations ({pendingInvites.length})
          </h2>
          {pendingInvites.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No pending invitations.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {pendingInvites.slice(0, 5).map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">
                    {inv.employee_name} ({ROLE_LABELS[inv.invited_role]})
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRevokeInvite(inv.id)}
                    className="text-rose-600 hover:underline"
                    title="Revoke"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
