"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  MessageSquarePlus,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  DERIVED_TABLE_META,
  formatRequestTypeLabel,
  type FloorActivityRow,
  type FloorOrderRow,
  type FloorServiceRequestRow,
  type FloorTableCardData,
  type WaiterStaffMember,
} from "@/constants/floor";
import { formatMoney } from "@/constants/ordering";
import type { TableStatusValue } from "@/constants/tables";
import { cn } from "@/lib/utils/cn";
import {
  addTableServiceNoteAction,
  assignWaiterToTableAction,
  markOrderServedAction,
  requestManagerAssistanceAction,
  transitionTableLifecycleAction,
} from "@/services/floor-actions";
import type { RestaurantOutlet } from "@/types/database";
import { StaffShell } from "@/components/floor/staff-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TableDetailViewProps {
  outlet: RestaurantOutlet;
  outlets: RestaurantOutlet[];
  staffName: string;
  isManager: boolean;
  table: FloorTableCardData;
  orders: FloorOrderRow[];
  requests: FloorServiceRequestRow[];
  activities: FloorActivityRow[];
  staff: WaiterStaffMember[];
  notes: Array<{
    id: string;
    note: string;
    created_at: string;
    author_name: string;
  }>;
}

export function TableDetailView({
  outlet,
  outlets,
  staffName,
  isManager,
  table,
  orders,
  requests,
  activities,
  staff,
  notes,
}: TableDetailViewProps) {
  const router = useRouter();
  const [noteInput, setNoteInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const meta = DERIVED_TABLE_META[table.display_state];

  async function handleAssignWaiter(waiterId: string) {
    setBusy(true);
    const res = await assignWaiterToTableAction({
      tableId: table.id,
      waiterProfileId: waiterId || null,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Waiter assignment updated.");
    router.refresh();
  }

  async function handleLifecycle(targetStatus: TableStatusValue) {
    setBusy(true);
    const res = await transitionTableLifecycleAction({
      tableId: table.id,
      targetStatus,
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Table ${table.table_number} updated to ${targetStatus}.`);
    router.refresh();
  }

  async function handleServeOrder(orderId: string) {
    setBusy(true);
    const res = await markOrderServedAction({ orderId });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Order marked served.");
    router.refresh();
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteInput.trim() || busy) return;
    setBusy(true);
    const res = await addTableServiceNoteAction({
      tableId: table.id,
      outletId: outlet.id,
      note: noteInput.trim(),
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Service note saved.");
    setNoteInput("");
    router.refresh();
  }

  async function handleRequestManager() {
    setBusy(true);
    const res = await requestManagerAssistanceAction(
      table.id,
      outlet.id,
      `Table ${table.table_number} floor support`
    );
    setBusy(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Manager assistance request sent.");
    router.refresh();
  }

  return (
    <StaffShell
      outlet={outlet}
      outlets={outlets}
      staffName={staffName}
      isManager={isManager}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" size="sm">
              <Link href={`/staff/floor?outlet=${outlet.id}`}>
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back to Floor
              </Link>
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold font-mono">
                  Table {table.table_number}
                </h1>
                <Badge variant="outline" className={meta.badgeClass}>
                  {meta.label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {table.section_name} • {table.capacity} seats •{" "}
                {table.assigned_waiter_name
                  ? `Waiter: ${table.assigned_waiter_name}`
                  : "Unassigned"}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void handleRequestManager()}
            className="border-amber-300 text-amber-700 hover:bg-amber-50 dark:text-amber-300"
          >
            <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
            Request Manager Assistance
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Orders & Service Requests */}
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Active Orders ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active orders on this table.
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-xl border border-border p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-mono font-bold">
                            #{o.order_number}
                          </span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {formatMoney(o.total_amount, o.currency)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className="capitalize">{o.status}</Badge>
                          {o.status === "ready" && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => void handleServeOrder(o.id)}
                              className="h-7 bg-emerald-600 text-white hover:bg-emerald-500 text-xs"
                            >
                              <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                              Mark Served
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1 text-xs">
                        {o.items.map((it) => (
                          <div key={it.id} className="flex justify-between">
                            <span>
                              {it.quantity} &times; {it.item_name}
                              {it.variant_name ? ` (${it.variant_name})` : ""}
                            </span>
                            <span className="capitalize text-muted-foreground">
                              {it.kitchen_status}
                            </span>
                          </div>
                        ))}
                      </div>
                      {o.special_instructions && (
                        <p className="text-xs italic text-muted-foreground">
                          Customer note: {o.special_instructions}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#E62E4D]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Table Service Requests
                </h2>
              </div>
              {requests.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No service requests for this table.
                </p>
              ) : (
                <div className="divide-y divide-border text-xs">
                  {requests.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between py-2.5"
                    >
                      <div>
                        <p className="font-semibold">
                          {formatRequestTypeLabel(r.request_type)}
                        </p>
                        {r.notes && (
                          <p className="text-muted-foreground">{r.notes}</p>
                        )}
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {r.status.replace("_", " ")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right: Controls, Assignment & Notes */}
          <div className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Table Lifecycle
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "occupied", label: "Occupied" },
                    { value: "reserved", label: "Reserved" },
                    { value: "cleaning", label: "Cleaning" },
                    { value: "available", label: "Available" },
                    { value: "out_of_service", label: "Out of Service" },
                  ] as const
                ).map((st) => (
                  <Button
                    key={st.value}
                    type="button"
                    size="sm"
                    variant={
                      table.raw_status === st.value ? "default" : "outline"
                    }
                    disabled={busy}
                    onClick={() => void handleLifecycle(st.value)}
                    className={cn(
                      "text-xs",
                      table.raw_status === st.value &&
                        "bg-[#E62E4D] text-white hover:bg-[#D12240]"
                    )}
                  >
                    {st.label}
                  </Button>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Final bill settlement &amp; session closure are handled in POS
                (Part 12).
              </p>
            </section>

            {isManager && (
              <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="h-4 w-4 text-[#E62E4D]" />
                  <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Assign Waiter
                  </h2>
                </div>
                <select
                  disabled={busy}
                  value={table.assigned_waiter_id ?? ""}
                  onChange={(e) => void handleAssignWaiter(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm"
                >
                  <option value="">Unassigned</option>
                  {staff.map((w) => (
                    <option key={w.user_id} value={w.user_id}>
                      {w.full_name} ({w.assigned_table_count} tables)
                    </option>
                  ))}
                </select>
              </section>
            )}

            <section className="rounded-2xl border border-border bg-surface p-5 space-y-3">
              <div className="flex items-center gap-1.5">
                <MessageSquarePlus className="h-4 w-4 text-[#E62E4D]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Internal Service Notes
                </h2>
              </div>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <Input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add floor note..."
                  className="h-8 text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={busy || !noteInput.trim()}
                  className="h-8 bg-[#E62E4D] text-white hover:bg-[#D12240]"
                >
                  Add
                </Button>
              </form>
              <div className="space-y-2 text-xs max-h-48 overflow-y-auto">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-border/60 bg-muted/20 p-2.5"
                  >
                    <p>{n.note}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {n.author_name} •{" "}
                      {new Date(n.created_at).toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Table Activity History
              </h2>
              <div className="space-y-1.5 text-xs max-h-40 overflow-y-auto">
                {activities.length === 0 ? (
                  <p className="text-muted-foreground">No activity yet.</p>
                ) : (
                  activities.map((a) => (
                    <p key={a.id} className="text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {a.activity_type.replaceAll("_", " ")}
                      </span>{" "}
                      • {a.actor_name ?? "System"}
                    </p>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </StaffShell>
  );
}
