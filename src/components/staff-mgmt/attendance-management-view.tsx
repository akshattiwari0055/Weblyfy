"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import type { StaffAttendanceRow } from "@/constants/staff";
import { correctAttendanceAction } from "@/services/staff-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AttendanceManagementView({
  attendance,
}: {
  attendance: StaffAttendanceRow[];
}) {
  const router = useRouter();
  const [dateFilter, setDateFilter] = React.useState("");
  const [correctTarget, setCorrectTarget] =
    React.useState<StaffAttendanceRow | null>(null);
  const [status, setStatus] =
    React.useState<StaffAttendanceRow["attendance_status"]>("present");
  const [reason, setReason] = React.useState("");

  const filtered = React.useMemo(() => {
    if (!dateFilter) return attendance;
    return attendance.filter((a) => a.work_date === dateFilter);
  }, [attendance, dateFilter]);

  function exportCsv() {
    const header = "Employee,Code,Outlet,Date,CheckIn,CheckOut,Status,Note\n";
    const body = filtered
      .map((a) =>
        [
          `"${a.employee_name}"`,
          a.employee_code,
          `"${a.outlet_name}"`,
          a.work_date,
          a.check_in_at ?? "",
          a.check_out_at ?? "",
          a.attendance_status,
          `"${a.correction_reason ?? ""}"`,
        ].join(",")
      )
      .join("\n");

    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `weblyfy-attendance-${dateFilter || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCorrect() {
    if (!correctTarget) return;
    const res = await correctAttendanceAction({
      attendanceId: correctTarget.id,
      attendanceStatus: status,
      correctionReason: reason,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Attendance corrected.");
    setCorrectTarget(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/staff">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Staff
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold">Attendance Management</h1>
            <p className="text-xs text-muted-foreground">
              Review check-ins, late arrivals, and audit-logged corrections.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 w-40"
          />
          <Button type="button" variant="outline" size="sm" onClick={exportCsv}>
            <Download className="mr-1.5 h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Outlet</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Check In</th>
              <th className="px-4 py-3">Check Out</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-xs text-muted-foreground"
                >
                  No attendance records found.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium">
                    {row.employee_name}
                  </td>
                  <td className="px-4 py-3 text-xs">{row.outlet_name}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {row.work_date}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {row.check_in_at
                      ? new Date(row.check_in_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {row.check_out_at
                      ? new Date(row.check_out_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Active"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize text-[11px]">
                      {row.attendance_status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setCorrectTarget(row);
                        setStatus(row.attendance_status);
                        setReason(row.correction_reason ?? "");
                      }}
                      className="h-7 text-xs text-[#E62E4D]"
                    >
                      Correct
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(correctTarget)}
        onOpenChange={(open) => {
          if (!open) setCorrectTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Correct Attendance — {correctTarget?.employee_name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Status</Label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(
                    e.target.value as StaffAttendanceRow["attendance_status"]
                  )
                }
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
              >
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
                <option value="absent">Absent</option>
                <option value="on_leave">On Leave</option>
                <option value="incomplete">Incomplete</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label>Correction Reason *</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="E.g. Forgot to tap check-out"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCorrectTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={reason.trim().length < 3}
              onClick={() => void handleCorrect()}
              className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
            >
              Save Correction
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
