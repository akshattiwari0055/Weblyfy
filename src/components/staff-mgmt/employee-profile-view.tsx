"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import { ROLE_LABELS } from "@/constants/roles";
import {
  DEPARTMENT_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  type EmployeeProfileRow,
  type EmploymentType,
  type StaffAttendanceRow,
  type StaffLeaveRow,
  type StaffShiftRow,
} from "@/constants/staff";
import {
  setEmployeeStatusAction,
  updateEmployeeAction,
} from "@/services/staff-actions";
import type { OrganisationRole, RestaurantOutlet } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface EmployeeProfileViewProps {
  employee: EmployeeProfileRow;
  outlets: RestaurantOutlet[];
  shifts: StaffShiftRow[];
  attendance: StaffAttendanceRow[];
  leaves: StaffLeaveRow[];
  isOwner: boolean;
  defaultEditMode?: boolean;
}

export function EmployeeProfileView({
  employee,
  outlets,
  shifts,
  attendance,
  leaves,
  isOwner,
  defaultEditMode = false,
}: EmployeeProfileViewProps) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(defaultEditMode);
  const [saving, setSaving] = React.useState(false);

  const [fullName, setFullName] = React.useState(employee.full_name);
  const [phone, setPhone] = React.useState(employee.phone ?? "");
  const [emergencyContact, setEmergencyContact] = React.useState(
    employee.emergency_contact ?? ""
  );
  const [jobTitle, setJobTitle] = React.useState(employee.job_title);
  const [department, setDepartment] = React.useState(employee.department);
  const [employmentType, setEmploymentType] = React.useState<EmploymentType>(
    employee.employment_type
  );
  const [salaryMonthly, setSalaryMonthly] = React.useState(
    employee.salary_monthly !== null ? String(employee.salary_monthly) : ""
  );
  const [role, setRole] = React.useState<OrganisationRole>(
    employee.primary_role ?? "waiter"
  );
  const [outletIds, setOutletIds] = React.useState<string[]>(() =>
    employee.outlets.map((o) => o.outlet_id)
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateEmployeeAction({
      employeeId: employee.id,
      fullName,
      phone,
      emergencyContact,
      jobTitle,
      department,
      employmentType,
      salaryMonthly:
        isOwner && salaryMonthly ? Number(salaryMonthly) : null,
      role,
      outletIds,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Employee profile updated.");
    setEditing(false);
    router.refresh();
  }

  async function handleStatus(
    status: "active" | "suspended" | "inactive"
  ) {
    const res = await setEmployeeStatusAction(employee.id, status);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Employee marked ${status}.`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/staff">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Directory
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">{employee.full_name}</h1>
              <Badge variant="outline" className="capitalize">
                {employee.employment_status}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {employee.employee_code} • {employee.job_title} •{" "}
              {employee.department}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? "Cancel Edit" : "Edit Profile"}
          </Button>
          {employee.employment_status === "active" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleStatus("suspended")}
              className="border-rose-300 text-rose-600"
            >
              Suspend Access
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleStatus("active")}
              className="bg-emerald-600 text-white"
            >
              Activate Access
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-border bg-surface p-6 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Job Title</Label>
              <Input
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Department</Label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
              >
                {DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Employment Type</Label>
              <select
                value={employmentType}
                onChange={(e) =>
                  setEmploymentType(e.target.value as EmploymentType)
                }
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
              >
                {EMPLOYMENT_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Role</Label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as OrganisationRole)}
                className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm"
              >
                <option value="waiter">Waiter</option>
                <option value="kitchen_staff">Kitchen Staff</option>
                <option value="cashier">Cashier</option>
                <option value="restaurant_manager">Outlet Manager</option>
                {isOwner && (
                  <option value="restaurant_owner">Organisation Owner</option>
                )}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Emergency Contact</Label>
              <Input
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
              />
            </div>
            {isOwner && (
              <div className="space-y-1">
                <Label>Monthly Salary (₹)</Label>
                <Input
                  type="number"
                  value={salaryMonthly}
                  onChange={(e) => setSalaryMonthly(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Assigned Outlets</Label>
            <div className="flex flex-wrap gap-2">
              {outlets.map((o) => (
                <label
                  key={o.id}
                  className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={outletIds.includes(o.id)}
                    onChange={() =>
                      setOutletIds((prev) =>
                        prev.includes(o.id)
                          ? prev.filter((x) => x !== o.id)
                          : [...prev, o.id]
                      )
                    }
                  />
                  <span>{o.name}</span>
                </label>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="bg-[#E62E4D] text-white hover:bg-[#D12240]"
          >
            <Save className="mr-1.5 h-4 w-4" />
            Save Changes
          </Button>
        </form>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 text-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Details &amp; Role
            </h2>
            <p>
              <strong>Email:</strong> {employee.email}
            </p>
            <p>
              <strong>Phone:</strong> {employee.phone || "-"}
            </p>
            <p>
              <strong>Role:</strong>{" "}
              {employee.primary_role
                ? ROLE_LABELS[employee.primary_role]
                : "-"}
            </p>
            <p>
              <strong>Outlets:</strong>{" "}
              {employee.outlets.map((o) => o.outlet_name).join(", ") || "-"}
            </p>
            <p>
              <strong>Emergency:</strong> {employee.emergency_contact || "-"}
            </p>
            {isOwner && employee.salary_monthly !== null && (
              <p>
                <strong>Monthly Salary:</strong> ₹
                {employee.salary_monthly.toLocaleString("en-IN")}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 text-xs">
            <h2 className="font-bold uppercase tracking-wider text-muted-foreground">
              Recent Attendance ({attendance.length})
            </h2>
            {attendance.slice(0, 6).map((a) => (
              <div key={a.id} className="flex justify-between py-1">
                <span>{a.work_date}</span>
                <Badge variant="outline" className="capitalize">
                  {a.attendance_status}
                </Badge>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 space-y-2 text-xs">
            <h2 className="font-bold uppercase tracking-wider text-muted-foreground">
              Shifts ({shifts.length}) &amp; Leaves ({leaves.length})
            </h2>
            {shifts.slice(0, 4).map((s) => (
              <p key={s.id}>
                Shift: <strong>{s.shift_name}</strong> ({s.outlet_name})
              </p>
            ))}
            {leaves.slice(0, 4).map((l) => (
              <p key={l.id}>
                Leave: {l.start_date} → {l.end_date} ({l.status})
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
