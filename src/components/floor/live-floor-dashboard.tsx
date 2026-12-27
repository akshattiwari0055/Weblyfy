"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Grid2X2,
  Map as MapIcon,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  DERIVED_TABLE_META,
  formatRequestTypeLabel,
  type DerivedTableDisplayState,
  type FloorActivityRow,
  type FloorSectionItem,
  type FloorServiceRequestRow,
  type FloorTableCardData,
  type WaiterStaffMember,
} from "@/constants/floor";
import { formatMoney } from "@/constants/ordering";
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

interface LiveFloorDashboardProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  currentUserId: string;
  staffName: string;
  isManager: boolean;
  sections: FloorSectionItem[];
  tables: FloorTableCardData[];
  requests: FloorServiceRequestRow[];
  staff: WaiterStaffMember[];
  activities: FloorActivityRow[];
}

export function LiveFloorDashboard({
  outlet,
  outlets,
  currentUserId,
  staffName,
  isManager,
  sections,
  tables,
  requests,
  staff,
  activities,
}: LiveFloorDashboardProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = React.useState<"grid" | "floor">("grid");
  const [selectedSectionId, setSelectedSectionId] =
    React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<
    DerivedTableDisplayState | "all"
  >("all");
  const [waiterFilter, setWaiterFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [connectionState, setConnectionState] = React.useState<
    "connected" | "reconnecting" | "offline"
  >("connected");
  const [nowMs, setNowMs] = React.useState<number>(() => Date.now());
  const [busyReqId, setBusyReqId] = React.useState<string | null>(null);
  const [dismissTarget, setDismissTarget] =
    React.useState<FloorServiceRequestRow | null>(null);
  const [dismissReason, setDismissReason] = React.useState("");

  React.useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Realtime subscriptions scoped strictly to this outlet
  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`floor-outlet-${outlet.id}`)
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
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "restaurant_tables",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "waiter_assignments",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => router.refresh()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "table_sessions",
          filter: `outlet_id=eq.${outlet.id}`,
        },
        () => router.refresh()
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setConnectionState("connected");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnectionState("reconnecting");
        } else if (status === "CLOSED") {
          setConnectionState("offline");
        }
      });

    const safetyPoll = window.setInterval(() => router.refresh(), 30000);
    return () => {
      window.clearInterval(safetyPoll);
      void supabase.removeChannel(channel);
    };
  }, [outlet.id, router]);

  const activeRequests = React.useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status === "pending" ||
          r.status === "acknowledged" ||
          r.status === "in_progress"
      ),
    [requests]
  );

  const kpis = React.useMemo(() => {
    const total = tables.length;
    const available = tables.filter(
      (t) => t.display_state === "available"
    ).length;
    const occupied = tables.filter(
      (t) =>
        t.display_state === "occupied" || t.display_state === "bill_requested"
    ).length;
    const reserved = tables.filter(
      (t) => t.display_state === "reserved"
    ).length;
    const pendingReqs = requests.filter((r) => r.status === "pending").length;
    const attention = tables.filter(
      (t) =>
        t.pending_request_count > 0 ||
        t.has_ready_order ||
        t.display_state === "bill_requested"
    ).length;
    return {
      total,
      available,
      occupied,
      reserved,
      pendingReqs,
      attention,
    };
  }, [requests, tables]);

  const filteredTables = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tables.filter((t) => {
      if (selectedSectionId !== "all" && t.section_id !== selectedSectionId) {
        return false;
      }
      if (statusFilter !== "all" && t.display_state !== statusFilter) {
        return false;
      }
      if (waiterFilter === "mine" && t.assigned_waiter_id !== currentUserId) {
        return false;
      }
      if (waiterFilter === "unassigned" && t.assigned_waiter_id !== null) {
        return false;
      }
      if (
        waiterFilter !== "all" &&
        waiterFilter !== "mine" &&
        waiterFilter !== "unassigned" &&
        t.assigned_waiter_id !== waiterFilter
      ) {
        return false;
      }
      if (q && !t.table_number.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [
    currentUserId,
    searchQuery,
    selectedSectionId,
    statusFilter,
    tables,
    waiterFilter,
  ]);

  async function handleRequestAction(
    requestId: string,
    targetStatus: "acknowledged" | "in_progress" | "completed" | "dismissed",
    note?: string
  ) {
    setBusyReqId(requestId);
    const res = await transitionServiceRequestAction({
      requestId,
      targetStatus,
      note,
    });
    setBusyReqId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Request marked ${targetStatus.replace("_", " ")}.`);
    router.refresh();
  }

  return (
    <StaffShell
      outlet={outlet}
      outlets={outlets}
      staffName={staffName}
      isManager={isManager}
      connectionState={connectionState}
    >
      <div className="space-y-5">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Total Tables", value: kpis.total, tone: "text-foreground" },
            { label: "Available", value: kpis.available, tone: "text-emerald-600" },
            { label: "Occupied", value: kpis.occupied, tone: "text-sky-600" },
            { label: "Reserved", value: kpis.reserved, tone: "text-amber-600" },
            {
              label: "Pending Requests",
              value: kpis.pendingReqs,
              tone: "text-[#E62E4D]",
            },
            {
              label: "Needs Attention",
              value: kpis.attention,
              tone: "text-rose-600",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-border bg-surface p-3.5 shadow-2xs"
            >
              <p className="text-xs font-medium text-muted-foreground">
                {kpi.label}
              </p>
              <p className={cn("mt-1 text-2xl font-bold font-mono", kpi.tone)}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Filter & View Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-48">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search table #..."
                className="h-8 pl-8 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as DerivedTableDisplayState | "all"
                )
              }
              className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="bill_requested">Bill Requested</option>
              <option value="reserved">Reserved</option>
              <option value="cleaning">Cleaning</option>
              <option value="out_of_service">Out of Service</option>
            </select>

            <select
              value={waiterFilter}
              onChange={(e) => setWaiterFilter(e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
            >
              <option value="all">All Waiters</option>
              <option value="mine">My Assigned Tables</option>
              <option value="unassigned">Unassigned Tables</option>
              {staff.map((w) => (
                <option key={w.user_id} value={w.user_id}>
                  {w.full_name} ({w.assigned_table_count})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium",
                  viewMode === "grid"
                    ? "bg-surface text-foreground shadow-2xs"
                    : "text-muted-foreground"
                )}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("floor")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium",
                  viewMode === "floor"
                    ? "bg-surface text-foreground shadow-2xs"
                    : "text-muted-foreground"
                )}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Floor Plan
              </button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.refresh()}
              className="h-8 text-xs"
            >
              <RefreshCw className="mr-1 h-3 w-3" />
              Sync
            </Button>
          </div>
        </div>

        {/* 3-Column Layout: Left Sections | Center Tables | Right Queue */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Sidebar: Sections & Waiter Workload */}
          <aside className="space-y-4 lg:col-span-2">
            <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Floor Sections
              </h2>
              <div className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
                <button
                  type="button"
                  onClick={() => setSelectedSectionId("all")}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap",
                    selectedSectionId === "all"
                      ? "bg-[#E62E4D]/10 text-[#E62E4D] font-semibold"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span>All Sections</span>
                  <span className="font-mono">{tables.length}</span>
                </button>
                {sections.map((sec) => {
                  const count = tables.filter(
                    (t) => t.section_id === sec.id
                  ).length;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap",
                        selectedSectionId === sec.id
                          ? "bg-[#E62E4D]/10 text-[#E62E4D] font-semibold"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <span>{sec.name}</span>
                      <span className="font-mono">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {staff.length > 0 && (
              <div className="hidden lg:block rounded-xl border border-border bg-surface p-3 space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#E62E4D]" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Staff Workload
                  </h2>
                </div>
                <div className="space-y-2">
                  {staff.map((w) => (
                    <div
                      key={w.user_id}
                      className="rounded-lg border border-border/70 bg-muted/30 p-2 text-xs"
                    >
                      <p className="font-semibold truncate">{w.full_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {w.assigned_table_count} tables • {w.active_request_count}{" "}
                        active req
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Center: Interactive Table Grid / Floor Plan */}
          <section className="lg:col-span-7">
            {filteredTables.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border bg-surface text-sm text-muted-foreground">
                No tables match your current filters.
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredTables.map((table) => {
                  const meta = DERIVED_TABLE_META[table.display_state];
                  const sessionMins = table.session_started_at
                    ? Math.max(
                        0,
                        Math.floor(
                          (nowMs -
                            new Date(table.session_started_at).getTime()) /
                            60000
                        )
                      )
                    : null;

                  return (
                    <Link
                      key={table.id}
                      href={`/staff/tables/${table.id}?outlet=${outlet.id}`}
                      className={cn(
                        "group flex flex-col justify-between rounded-xl border bg-surface p-4 shadow-2xs transition-all hover:shadow-sm",
                        meta.cardBorder
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-lg font-bold">
                                {table.table_number}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {table.capacity} seats
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {table.section_name}
                            </p>
                          </div>

                          <Badge
                            variant="outline"
                            className={cn("text-[11px]", meta.badgeClass)}
                          >
                            <span
                              className={cn(
                                "mr-1.5 h-1.5 w-1.5 rounded-full",
                                meta.dotClass
                              )}
                            />
                            {meta.label}
                          </Badge>
                        </div>

                        {(table.has_ready_order ||
                          table.pending_request_count > 0) && (
                          <div className="flex flex-wrap gap-1.5">
                            {table.has_ready_order && (
                              <Badge className="bg-emerald-600 text-white text-[10px]">
                                Food Ready to Serve
                              </Badge>
                            )}
                            {table.pending_request_count > 0 && (
                              <Badge className="bg-[#E62E4D] text-white text-[10px]">
                                {table.pending_request_count} Request
                                {table.pending_request_count > 1 ? "s" : ""}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 space-y-1 border-t border-border/60 pt-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">
                            Waiter
                          </span>
                          <span className="font-medium">
                            {table.assigned_waiter_name ?? "Unassigned"}
                          </span>
                        </div>
                        {table.active_order_total > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                              Active Bill ({table.latest_order_status})
                            </span>
                            <span className="font-semibold">
                              {formatMoney(
                                table.active_order_total,
                                table.currency
                              )}
                            </span>
                          </div>
                        )}
                        {sessionMins !== null && (
                          <div className="flex items-center justify-between text-muted-foreground">
                            <span>Session</span>
                            <span className="font-mono">{sessionMins}m</span>
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              /* Interactive Read-Only Visual Floor Plan View */
              <div className="overflow-auto rounded-2xl border border-border bg-surface p-4">
                <div
                  className="relative min-h-[540px] min-w-[780px] rounded-xl border border-dashed border-border bg-muted/20"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle, rgba(148,163,184,0.22) 1px, transparent 1px)",
                    backgroundSize: "24px 24px",
                  }}
                >
                  {filteredTables.map((table) => {
                    const meta = DERIVED_TABLE_META[table.display_state];
                    return (
                      <Link
                        key={table.id}
                        href={`/staff/tables/${table.id}?outlet=${outlet.id}`}
                        style={{
                          left: table.pos_x,
                          top: table.pos_y,
                          width: table.width,
                          height: table.height,
                          transform: `rotate(${table.rotation}deg)`,
                        }}
                        className={cn(
                          "absolute flex flex-col items-center justify-center border-2 bg-surface p-1.5 text-center shadow-xs transition-transform hover:scale-105",
                          table.shape === "circle"
                            ? "rounded-full"
                            : "rounded-xl",
                          meta.cardBorder
                        )}
                      >
                        <span className="font-mono text-xs font-bold">
                          {table.table_number}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {table.capacity}p
                        </span>
                        {(table.pending_request_count > 0 ||
                          table.has_ready_order) && (
                          <span className="mt-0.5 h-2 w-2 rounded-full bg-[#E62E4D]" />
                        )}
                      </Link>
                    );
                  })}
                </div>
                {isManager && (
                  <p className="mt-2 text-right text-xs text-muted-foreground">
                    Need to reposition tables?{" "}
                    <Link
                      href="/dashboard/tables"
                      className="font-medium text-[#E62E4D] hover:underline"
                    >
                      Edit Floor Layout &rarr;
                    </Link>
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Right Sidebar: Live Service Requests & Activity */}
          <aside className="space-y-4 lg:col-span-3">
            <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Bell className="h-4 w-4 text-[#E62E4D]" />
                  <h2 className="text-sm font-bold">Service Queue</h2>
                </div>
                <Link
                  href={`/staff/requests?outlet=${outlet.id}`}
                  className="text-xs font-medium text-[#E62E4D] hover:underline"
                >
                  View All
                </Link>
              </div>

              {activeRequests.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No pending service requests.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {activeRequests.slice(0, 8).map((req) => {
                    const waitMins = Math.max(
                      0,
                      Math.floor(
                        (nowMs - new Date(req.created_at).getTime()) / 60000
                      )
                    );
                    const overdue = waitMins >= 5;
                    const busy = busyReqId === req.id;

                    return (
                      <div
                        key={req.id}
                        className={cn(
                          "rounded-xl border p-3 text-xs space-y-2",
                          overdue
                            ? "border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/30"
                            : "border-border bg-muted/20"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-foreground">
                              {formatRequestTypeLabel(req.request_type)} • Table{" "}
                              {req.table_number}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {req.assigned_waiter_name
                                ? `Claimed by ${req.assigned_waiter_name}`
                                : "Unassigned"}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-mono text-[11px] font-semibold",
                              overdue ? "text-rose-600" : "text-muted-foreground"
                            )}
                          >
                            <Clock className="h-3 w-3" />
                            {waitMins}m
                          </span>
                        </div>

                        {req.notes && (
                          <p className="italic text-muted-foreground">
                            &ldquo;{req.notes}&rdquo;
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {req.status === "pending" && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void handleRequestAction(req.id, "acknowledged")
                              }
                              className="h-7 flex-1 bg-[#E62E4D] text-white hover:bg-[#D12240] text-[11px]"
                            >
                              <UserCheck className="mr-1 h-3 w-3" />
                              Claim
                            </Button>
                          )}
                          {(req.status === "acknowledged" ||
                            req.status === "in_progress") && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                void handleRequestAction(req.id, "completed")
                              }
                              className="h-7 flex-1 bg-emerald-600 text-white hover:bg-emerald-500 text-[11px]"
                            >
                              <Check className="mr-1 h-3 w-3" />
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
                            className="h-7 text-[11px]"
                          >
                            <XCircle className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Activity Feed */}
            <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Floor Activity
              </h2>
              {activities.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No recent floor events recorded.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                  {activities.slice(0, 10).map((act) => (
                    <div
                      key={act.id}
                      className="border-l-2 border-[#E62E4D]/50 pl-2.5 py-0.5"
                    >
                      <p className="font-medium text-foreground">
                        {act.activity_type.replaceAll("_", " ")}
                        {act.table_number ? ` • Table ${act.table_number}` : ""}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {act.actor_name ?? "System"} •{" "}
                        {new Date(act.created_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Dismiss Request Dialog */}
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
              Provide a brief reason for dismissing this request from Table{" "}
              {dismissTarget?.table_number}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="dismiss-reason">Reason *</Label>
            <Input
              id="dismiss-reason"
              value={dismissReason}
              onChange={(e) => setDismissReason(e.target.value)}
              placeholder="E.g. Guest cancelled request..."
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
                const target = dismissTarget;
                setDismissTarget(null);
                void handleRequestAction(
                  target.id,
                  "dismissed",
                  dismissReason.trim()
                );
              }}
              className="bg-rose-600 text-white hover:bg-rose-500"
            >
              Confirm Dismiss
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </StaffShell>
  );
}
