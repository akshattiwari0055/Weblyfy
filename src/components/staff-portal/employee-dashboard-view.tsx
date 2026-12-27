"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Calendar,
  CalendarOff,
  Check,
  Clock,
  LogIn,
  LogOut as LogOutIcon,
  User,
} from "lucide-react";
import { toast } from "sonner";
import type {
  EmployeeProfileRow,
  StaffAttendanceRow,
  StaffLeaveRow,
  StaffNotificationRow,
  StaffShiftRow,
} from "@/constants/staff";
import {
  markNotificationReadAction,
  staffCheckInAction,
  staffCheckOutAction,
} from "@/services/staff-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface EmployeeDashboardViewProps {
  staffName: string;
  employee: EmployeeProfileRow | null;
  myShifts: StaffShiftRow[];
  myAttendance: StaffAttendanceRow[];
  myLeaves: StaffLeaveRow[];
  notifications: StaffNotificationRow[];
}

export function EmployeeDashboardView({
  staffName,
  employee,
  myShifts,
  myAttendance,
  myLeaves,
  notifications,
}: EmployeeDashboardViewProps) {
  const router = useRouter();
  const [selectedOutletId, setSelectedOutletId] = React.useState(
    employee?.outlets[0]?.outlet_id ?? ""
  );
  const [busy, setBusy] = React.useState(false);

  const activeCheckIn = myAttendance.find(
    (a) => a.check_in_at && !a.check_out_at
  );
  const upcomingShifts = myShifts.filter((s) => s.status === "scheduled");

  async function handleCheckIn() {
    if (!selectedOutletId) return;
    setBusy(true);
    const res = await staffCheckInAction(selectedOutletId);
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Checked in (${res.status ?? "present"}).`);
    router.refresh();
  }

  async function handleCheckOut() {
    setBusy(true);
    const res = await staffCheckOutAction();
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Checked out successfully.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Check-in Card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-6">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {staffName}</h1>
          <p className="text-sm text-muted-foreground">
            {employee
              ? `${employee.job_title} • ${employee.department} • ${employee.employee_code}`
              : "Staff workspace overview"}
          </p>
        </div>

        {employee && employee.outlets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {!activeCheckIn && employee.outlets.length > 1 && (
              <select
                value={selectedOutletId}
                onChange={(e) => setSelectedOutletId(e.target.value)}
                className="h-9 rounded-lg border border-border bg-background px-2.5 text-sm"
              >
                {employee.outlets.map((o) => (
                  <option key={o.outlet_id} value={o.outlet_id}>
                    {o.outlet_name}
                  </option>
                ))}
              </select>
            )}
            {activeCheckIn ? (
              <Button
                type="button"
                disabled={busy}
                onClick={() => void handleCheckOut()}
                variant="outline"
                className="border-rose-300 text-rose-600"
              >
                <LogOutIcon className="mr-1.5 h-4 w-4" />
                Check Out ({activeCheckIn.outlet_name})
              </Button>
            ) : (
              <Button
                type="button"
                disabled={busy || !selectedOutletId}
                onClick={() => void handleCheckIn()}
                className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
              >
                <LogIn className="mr-1.5 h-4 w-4" />
                Check In
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/staff/shifts"
          className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <Calendar className="h-5 w-5 text-[#E62E4D]" />
          <p className="mt-2 font-semibold text-sm">My Shifts</p>
          <p className="text-xs text-muted-foreground">
            {upcomingShifts.length} upcoming
          </p>
        </Link>
        <Link
          href="/staff/attendance"
          className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <Clock className="h-5 w-5 text-[#E62E4D]" />
          <p className="mt-2 font-semibold text-sm">Attendance</p>
          <p className="text-xs text-muted-foreground">
            {activeCheckIn ? "Currently checked in" : "Not checked in"}
          </p>
        </Link>
        <Link
          href="/staff/leave"
          className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <CalendarOff className="h-5 w-5 text-[#E62E4D]" />
          <p className="mt-2 font-semibold text-sm">Apply for Leave</p>
          <p className="text-xs text-muted-foreground">
            {myLeaves.filter((l) => l.status === "pending").length} pending
          </p>
        </Link>
        <Link
          href="/staff/profile"
          className="rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <User className="h-5 w-5 text-[#E62E4D]" />
          <p className="mt-2 font-semibold text-sm">My Profile</p>
          <p className="text-xs text-muted-foreground">
            View outlets &amp; role
          </p>
        </Link>
      </div>

      {/* Upcoming Shifts & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Upcoming Shifts
          </h2>
          {upcomingShifts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No upcoming shifts scheduled.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {upcomingShifts.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-border p-3 space-y-1"
                >
                  <div className="flex justify-between font-semibold">
                    <span>{s.shift_name}</span>
                    <Badge variant="outline">{s.outlet_name}</Badge>
                  </div>
                  <p className="text-muted-foreground">
                    {new Date(s.start_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Notifications ({notifications.filter((n) => !n.is_read).length}{" "}
              unread)
            </h2>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              You have no notifications.
            </p>
          ) : (
            <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-border p-3"
                >
                  <div>
                    <p className="font-semibold">{n.title}</p>
                    <p className="text-muted-foreground">{n.message}</p>
                  </div>
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() =>
                        void markNotificationReadAction(n.id).then(() =>
                          router.refresh()
                        )
                      }
                      className="text-[#E62E4D]"
                      title="Mark as read"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
