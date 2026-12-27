"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Calendar, Plus, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  DEPARTMENT_OPTIONS,
  SHIFT_TEMPLATES,
  type EmployeeProfileRow,
  type ShiftTemplateType,
  type StaffShiftRow,
} from "@/constants/staff";
import {
  cancelShiftAction,
  createShiftAction,
} from "@/services/staff-actions";
import type { RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ShiftManagementViewProps {
  outlets: RestaurantOutlet[];
  employees: EmployeeProfileRow[];
  shifts: StaffShiftRow[];
}

export function ShiftManagementView({
  outlets,
  employees,
  shifts,
}: ShiftManagementViewProps) {
  const router = useRouter();
  const [outletId, setOutletId] = React.useState(outlets[0]?.id ?? "");
  const [shiftName, setShiftName] = React.useState("Morning Shift");
  const [templateType, setTemplateType] =
    React.useState<ShiftTemplateType>("morning");
  const [department, setDepartment] = React.useState("Operations");
  const [shiftDate, setShiftDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [startTime, setStartTime] = React.useState("07:00");
  const [endTime, setEndTime] = React.useState("15:00");
  const [breakMinutes, setBreakMinutes] = React.useState(30);
  const [minStaff, setMinStaff] = React.useState(2);
  const [selectedEmpIds, setSelectedEmpIds] = React.useState<string[]>([]);
  const [creating, setCreating] = React.useState(false);

  function applyTemplate(t: ShiftTemplateType) {
    setTemplateType(t);
    const found = SHIFT_TEMPLATES.find((x) => x.value === t);
    if (found) {
      setShiftName(found.label);
      setStartTime(found.defaultStart);
      setEndTime(found.defaultEnd);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!outletId) return;
    setCreating(true);

    const startIso = new Date(`${shiftDate}T${startTime}:00`).toISOString();
    let endDateStr = shiftDate;
    if (endTime <= startTime) {
      // Overnight shift ends next calendar day
      const d = new Date(`${shiftDate}T00:00:00`);
      d.setDate(d.getDate() + 1);
      endDateStr = d.toISOString().slice(0, 10);
    }
    const endIso = new Date(`${endDateStr}T${endTime}:00`).toISOString();

    const res = await createShiftAction({
      outletId,
      shiftName,
      templateType,
      department,
      startAt: startIso,
      endAt: endIso,
      breakMinutes: Number(breakMinutes),
      minStaffRequired: Number(minStaff),
      employeeIds: selectedEmpIds,
    });
    setCreating(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.warning) {
      toast.warning(res.warning);
    } else {
      toast.success("Shift scheduled.");
    }
    setSelectedEmpIds([]);
    router.refresh();
  }

  async function handleCancel(shiftId: string) {
    const res = await cancelShiftAction(shiftId);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Shift cancelled.");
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
          <h1 className="text-xl font-bold">Shift Scheduling</h1>
          <p className="text-xs text-muted-foreground">
            Schedule shifts, handle overnight timings, and prevent overlapping
            assignments.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-border bg-surface p-5 space-y-4 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#E62E4D]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Create Shift
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Outlet</Label>
              <select
                value={outletId}
                onChange={(e) => setOutletId(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
              >
                {outlets.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Template</Label>
              <select
                value={templateType}
                onChange={(e) =>
                  applyTemplate(e.target.value as ShiftTemplateType)
                }
                className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
              >
                {SHIFT_TEMPLATES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Shift Name</Label>
              <Input
                value={shiftName}
                onChange={(e) => setShiftName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Department</Label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
              >
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Date</Label>
              <Input
                type="date"
                value={shiftDate}
                onChange={(e) => setShiftDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Min Staff</Label>
              <Input
                type="number"
                min={1}
                value={minStaff}
                onChange={(e) => setMinStaff(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Start Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">End Time (overnight supported)</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Break (minutes)</Label>
              <Input
                type="number"
                min={0}
                max={240}
                value={breakMinutes}
                onChange={(e) => setBreakMinutes(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Assign Staff</Label>
            <div className="max-h-40 overflow-y-auto space-y-1 rounded-lg border border-border p-2 text-xs">
              {employees.map((emp) => (
                <label
                  key={emp.id}
                  className="flex items-center gap-2 p-1 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedEmpIds.includes(emp.id)}
                    onChange={() =>
                      setSelectedEmpIds((prev) =>
                        prev.includes(emp.id)
                          ? prev.filter((x) => x !== emp.id)
                          : [...prev, emp.id]
                      )
                    }
                  />
                  <span>
                    {emp.full_name} ({emp.department})
                  </span>
                </label>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            disabled={creating}
            className="w-full bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Schedule Shift
          </Button>
        </form>

        <section className="rounded-2xl border border-border bg-surface p-5 space-y-3 lg:col-span-7">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Scheduled Shifts ({shifts.length})
          </h2>
          {shifts.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No shifts created yet.
            </p>
          ) : (
            <div className="space-y-3">
              {shifts.map((s) => {
                const understaffed =
                  s.status === "scheduled" &&
                  s.assignees.length < s.min_staff_required;
                return (
                  <div
                    key={s.id}
                    className="rounded-xl border border-border p-4 text-sm space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{s.shift_name}</span>
                          <Badge variant="outline">{s.outlet_name}</Badge>
                          {understaffed && (
                            <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px]">
                              Understaffed ({s.assignees.length}/
                              {s.min_staff_required})
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(s.start_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          →{" "}
                          {new Date(s.end_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {s.status}
                        </Badge>
                        {s.status === "scheduled" && (
                          <button
                            type="button"
                            onClick={() => void handleCancel(s.id)}
                            className="text-rose-600"
                            title="Cancel shift"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Assigned:{" "}
                      {s.assignees.length > 0
                        ? s.assignees.map((a) => a.full_name).join(", ")
                        : "No staff assigned"}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
