"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Clock,
  Play,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatRequestTypeLabel,
  type FloorServiceRequestRow,
  type WaiterStaffMember,
} from "@/constants/floor";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { transitionServiceRequestAction } from "@/services/floor-actions";
import type { RestaurantOutlet } from "@/types/database";
import { StaffShell } from "@/components/floor/staff-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ServiceRequestsViewProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  requests: FloorServiceRequestRow[];
  staff: WaiterStaffMember[];
}

export function ServiceRequestsView({
  outlet,
  outlets,
  staffName,
  isManager,
  requests,
  staff,
}: ServiceRequestsViewProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"active" | "completed" | "dismissed">(
    "active"
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [dismissTarget, setDismissTarget] =
    React.useState<FloorServiceRequestRow | null>(null);
  const [dismissReason, setDismissReason] = React.useState("");

  React.useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(t);
  }, []);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    const ch = supabase
      .channel(`req-queue-${outlet.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "service_requests",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => router.refresh()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(ch);
    };
  }, [outlet.id, router]);

  const filtered = React.useMemo(() => {
    return requests.filter((r) => {
      if (tab === "active") {
        return (
          r.status === "pending" ||
          r.status === "acknowledged" ||
          r.status === "in_progress"
        );
      }
      if (tab === "completed") {
        return r.status === "completed" || r.status === "resolved";
      }
      return r.status === "dismissed" || r.status === "cancelled";
    });
  }, [requests, tab]);

  async function runTransition(
    requestId: string,
    targetStatus: "acknowledged" | "in_progress" | "completed" | "dismissed",
    options?: { assignWaiterId?: string | null; note?: string }
  ) {
    setBusyId(requestId);
    const res = await transitionServiceRequestAction({
      requestId,
      targetStatus,
      assignWaiterId: options?.assignWaiterId,
      note: options?.note,
    });
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Service request updated.");
    router.refresh();
  }

  return (
    <StaffShell
      outlet={outlet}
      outlets={outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Waiter Service Request Queue</h1>
            <p className="text-xs text-muted-foreground">
              Real-time table calls, water refills, bill requests, and staff
              assistance.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-border bg-surface p-1">
            {(["active", "completed", "dismissed"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors",
                  tab === t
                    ? "bg-[#E62E4D] text-white"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center text-sm text-muted-foreground">
            No {tab} service requests.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((req) => {
              const waitMins = Math.max(
                0,
                Math.floor(
                  (nowMs - new Date(req.created_at).getTime()) / 60000
                )
              );
              const overdue = tab === "active" && waitMins >= 5;
              const busy = busyId === req.id;

              return (
                <div
                  key={req.id}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border bg-surface p-4 space-y-3",
                    overdue
                      ? "border-rose-300 ring-1 ring-rose-500/20"
                      : "border-border"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">
                            {formatRequestTypeLabel(req.request_type)}
                          </span>
                          <Badge variant="outline" className="font-mono">
                            Table {req.table_number}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(req.created_at).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}{" "}
                          •{" "}
                          {req.assigned_waiter_name
                            ? `Assigned: ${req.assigned_waiter_name}`
                            : "Unassigned"}
                        </p>
                      </div>

                      <div className="text-right space-y-1">
                        <Badge
                          variant="secondary"
                          className="capitalize text-[11px]"
                        >
                          {req.status.replace("_", " ")}
                        </Badge>
                        {tab === "active" && (
                          <p
                            className={cn(
                              "flex items-center justify-end gap-1 font-mono text-xs font-semibold",
                              overdue ? "text-rose-600" : "text-muted-foreground"
                            )}
                          >
                            <Clock className="h-3 w-3" />
                            {waitMins}m
                          </p>
                        )}
                      </div>
                    </div>

                    {req.notes && (
                      <p className="rounded-lg bg-muted/50 p-2 text-xs italic text-muted-foreground">
                        {req.notes}
                      </p>
                    )}

                    {req.dismiss_reason && (
                      <p className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                        Dismissed: {req.dismiss_reason}
                      </p>
                    )}
                  </div>

                  {tab === "active" && (
                    <div className="space-y-2 border-t border-border pt-3">
                      {isManager && staff.length > 0 && (
                        <select
                          disabled={busy}
                          value={req.assigned_waiter_id ?? ""}
                          onChange={(e) => {
                            if (!e.target.value) return;
                            void runTransition(req.id, "acknowledged", {
                              assignWaiterId: e.target.value,
                            });
                          }}
                          className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs"
                        >
                          <option value="">Assign to staff member...</option>
                          {staff.map((w) => (
                            <option key={w.user_id} value={w.user_id}>
                              {w.full_name}
                            </option>
                          ))}
                        </select>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {req.status === "pending" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void runTransition(req.id, "acknowledged")
                            }
                            className="h-8 flex-1 bg-[#E62E4D] text-white hover:bg-[#D12240] text-xs"
                          >
                            <UserCheck className="mr-1 h-3.5 w-3.5" />
                            Claim
                          </Button>
                        )}
                        {req.status === "acknowledged" && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void runTransition(req.id, "in_progress")
                            }
                            className="h-8 flex-1 bg-sky-600 text-white hover:bg-sky-500 text-xs"
                          >
                            <Play className="mr-1 h-3.5 w-3.5" />
                            Start
                          </Button>
                        )}
                        {(req.status === "acknowledged" ||
                          req.status === "in_progress") && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              void runTransition(req.id, "completed")
                            }
                            className="h-8 flex-1 bg-emerald-600 text-white hover:bg-emerald-500 text-xs"
                          >
                            <Check className="mr-1 h-3.5 w-3.5" />
                            Complete
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            setDismissTarget(req);
                            setDismissReason("");
                          }}
                          className="h-8 text-xs"
                        >
                          <XCircle className="mr-1 h-3.5 w-3.5" />
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(dismissTarget)}
        onOpenChange={(open) => {
          if (!open) setDismissTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              Dismiss Request
            </DialogTitle>
            <DialogDescription>
              Provide a mandatory reason for dismissing this service request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="q-dismiss">Reason *</Label>
            <Input
              id="q-dismiss"
              value={dismissReason}
              onChange={(e) => setDismissReason(e.target.value)}
              placeholder="E.g. Duplicate request..."
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDismissTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!dismissReason.trim()}
              onClick={() => {
                if (!dismissTarget) return;
                const t = dismissTarget;
                setDismissTarget(null);
                void runTransition(t.id, "dismissed", {
                  note: dismissReason.trim(),
                });
              }}
              className="bg-rose-600 text-white hover:bg-rose-500"
            >
              Dismiss
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </StaffShell>
  );
}
