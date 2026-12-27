"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { StaffLeaveRow } from "@/constants/staff";
import { reviewLeaveRequestAction } from "@/services/staff-actions";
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

export function LeaveManagementView({
  leaves,
}: {
  leaves: StaffLeaveRow[];
}) {
  const router = useRouter();
  const [rejectTarget, setRejectTarget] =
    React.useState<StaffLeaveRow | null>(null);
  const [reason, setReason] = React.useState("");

  async function handleReview(
    leaveId: string,
    decision: "approved" | "rejected",
    rejectionReason?: string
  ) {
    const res = await reviewLeaveRequestAction({
      leaveId,
      decision,
      rejectionReason,
    });
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Leave ${decision}.`);
    router.refresh();
  }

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
          <h1 className="text-xl font-bold">Leave Management</h1>
          <p className="text-xs text-muted-foreground">
            Approve or reject employee leave requests with audit logging.
          </p>
        </div>
      </div>

      {leaves.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted-foreground">
          No leave requests submitted yet.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {leaves.map((l) => (
            <div
              key={l.id}
              className="rounded-xl border border-border bg-surface p-4 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold">
                    {l.employee_name}{" "}
                    <span className="font-mono text-xs text-muted-foreground">
                      ({l.employee_code})
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {l.leave_type} Leave • {l.start_date} to {l.end_date}
                  </p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {l.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{l.reason}</p>
              {l.rejection_reason && (
                <p className="text-xs text-rose-600">
                  Rejection reason: {l.rejection_reason}
                </p>
              )}

              {l.status === "pending" && (
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleReview(l.id, "approved")}
                    className="bg-emerald-600 text-white hover:bg-emerald-500 text-xs"
                  >
                    <Check className="mr-1 h-3.5 w-3.5" />
                    Approve
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRejectTarget(l);
                      setReason("");
                    }}
                    className="border-rose-300 text-rose-600 text-xs"
                  >
                    <XCircle className="mr-1 h-3.5 w-3.5" />
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Reason *</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="E.g. Weekend peak staffing required"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!reason.trim()}
              onClick={() => {
                if (!rejectTarget) return;
                const target = rejectTarget;
                setRejectTarget(null);
                void handleReview(target.id, "rejected", reason.trim());
              }}
              className="bg-rose-600 text-white"
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
