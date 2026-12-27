"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarOff, Plus, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  LEAVE_TYPE_OPTIONS,
  type LeaveType,
  type StaffLeaveRow,
} from "@/constants/staff";
import {
  cancelLeaveRequestAction,
  submitLeaveRequestAction,
} from "@/services/staff-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EmployeeLeaveView({
  myLeaves,
}: {
  myLeaves: StaffLeaveRow[];
}) {
  const router = useRouter();
  const [leaveType, setLeaveType] = React.useState<LeaveType>("casual");
  const [startDate, setStartDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await submitLeaveRequestAction({
      leaveType,
      startDate,
      endDate,
      reason,
    });
    setSubmitting(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Leave request submitted.");
    setReason("");
    router.refresh();
  }

  async function handleCancel(id: string) {
    const res = await cancelLeaveRequestAction(id);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Leave request cancelled.");
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-5"
      >
        <div className="flex items-center gap-2">
          <CalendarOff className="h-4 w-4 text-[#E62E4D]" />
          <h1 className="text-base font-bold">Apply for Leave</h1>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Leave Type</Label>
          <select
            value={leaveType}
            onChange={(e) => setLeaveType(e.target.value as LeaveType)}
            className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
          >
            {LEAVE_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Start Date</Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">End Date</Label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Reason *</Label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            required
            placeholder="Reason for leave..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>

        <Button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Submit Request
        </Button>
      </form>

      <section className="rounded-2xl border border-border bg-surface p-5 space-y-3 lg:col-span-7">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          My Leave History ({myLeaves.length})
        </h2>
        {myLeaves.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            You have not submitted any leave requests.
          </p>
        ) : (
          <div className="space-y-2.5">
            {myLeaves.map((l) => (
              <div
                key={l.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5 text-sm"
              >
                <div>
                  <p className="font-semibold capitalize">
                    {l.leave_type} Leave • {l.start_date} → {l.end_date}
                  </p>
                  <p className="text-xs text-muted-foreground">{l.reason}</p>
                  {l.rejection_reason && (
                    <p className="mt-1 text-xs text-rose-600">
                      Rejected: {l.rejection_reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">
                    {l.status}
                  </Badge>
                  {l.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => void handleCancel(l.id)}
                      className="text-rose-600"
                      title="Cancel request"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
