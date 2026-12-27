import type {
  CustomRoleRow,
  EmployeeProfileRow,
  StaffAttendanceRow,
  StaffInvitationRow,
  StaffLeaveRow,
  StaffNotificationRow,
  StaffShiftRow,
} from "@/constants/staff";
import { MANAGEMENT_ROLES, OWNER_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OrganisationRole } from "@/types/database";

export async function requireStaffManagerContext() {
  const ctx = await requireAuthContext();
  const isOwner =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership && OWNER_ROLES.includes(ctx.activeMembership.role)
    );
  const isManager =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );
  return { ctx, isOwner, isManager };
}

export async function getOrganisationStaffData(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      employees: [] as EmployeeProfileRow[],
      invitations: [] as StaffInvitationRow[],
      shifts: [] as StaffShiftRow[],
      attendance: [] as StaffAttendanceRow[],
      leaves: [] as StaffLeaveRow[],
      customRoles: [] as CustomRoleRow[],
      activityLogs: [] as Array<{
        id: string;
        activity_type: string;
        employee_name: string | null;
        actor_name: string | null;
        created_at: string;
      }>,
    };
  }

  const [
    empRes,
    outletAssignRes,
    invRes,
    shiftsRes,
    attRes,
    leaveRes,
    rolesRes,
    outletsRes,
    activityRes,
  ] = await Promise.all([
    supabase
      .from("employee_profiles")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("employee_outlet_assignments")
      .select("id, employee_profile_id, outlet_id, role, status")
      .eq("organisation_id", organisationId)
      .eq("status", "active"),
    supabase
      .from("staff_invitations")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("staff_shifts")
      .select(
        `
        *,
        assignees:staff_shift_assignments (
          employee_profile_id,
          assignment_status
        )
      `
      )
      .eq("organisation_id", organisationId)
      .order("start_at", { ascending: true })
      .limit(100),
    supabase
      .from("staff_attendance")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("work_date", { ascending: false })
      .order("check_in_at", { ascending: false })
      .limit(100),
    supabase
      .from("staff_leave_requests")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("custom_roles")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("name", { ascending: true }),
    supabase
      .from("restaurant_outlets")
      .select("id, name")
      .eq("organisation_id", organisationId),
    supabase
      .from("staff_activity_logs")
      .select("id, activity_type, employee_profile_id, actor_profile_id, created_at")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const outletMap = new Map<string, string>();
  for (const o of (outletsRes.data as Array<{ id: string; name: string }> | null) ?? []) {
    outletMap.set(o.id, o.name);
  }

  const assignmentsByEmp = new Map<
    string,
    Array<{ id: string; outlet_id: string; outlet_name: string; role: OrganisationRole }>
  >();
  for (const a of (outletAssignRes.data as Array<{
    id: string;
    employee_profile_id: string;
    outlet_id: string;
    role: OrganisationRole;
  }> | null) ?? []) {
    const list = assignmentsByEmp.get(a.employee_profile_id) ?? [];
    list.push({
      id: a.id,
      outlet_id: a.outlet_id,
      outlet_name: outletMap.get(a.outlet_id) ?? "Outlet",
      role: a.role,
    });
    assignmentsByEmp.set(a.employee_profile_id, list);
  }

  const rawEmployees =
    (empRes.data as Array<Omit<EmployeeProfileRow, "outlets" | "primary_role">> | null) ??
    [];

  const employees: EmployeeProfileRow[] = rawEmployees.map((e) => {
    const outlets = assignmentsByEmp.get(e.id) ?? [];
    return {
      ...e,
      salary_monthly:
        e.salary_monthly !== null ? Number(e.salary_monthly) : null,
      outlets,
      primary_role: outlets[0]?.role ?? null,
    };
  });

  const empMap = new Map(employees.map((e) => [e.id, e]));
  const empByProfile = new Map(
    employees.filter((e) => e.profile_id).map((e) => [e.profile_id!, e.full_name])
  );

  const invitations: StaffInvitationRow[] = (
    (invRes.data as Array<{
      id: string;
      employee_profile_id: string;
      email: string;
      invited_role: OrganisationRole;
      status: "pending" | "accepted" | "revoked" | "expired";
      expires_at: string;
      created_at: string;
    }> | null) ?? []
  ).map((inv) => ({
    ...inv,
    employee_name: empMap.get(inv.employee_profile_id)?.full_name ?? inv.email,
  }));

  const rawShifts =
    (shiftsRes.data as unknown as Array<
      Omit<StaffShiftRow, "outlet_name" | "assignees"> & {
        assignees: Array<{
          employee_profile_id: string;
          assignment_status: string;
        }>;
      }
    > | null) ?? [];

  const shifts: StaffShiftRow[] = rawShifts.map((s) => ({
    ...s,
    outlet_name: outletMap.get(s.outlet_id) ?? "Outlet",
    assignees: (s.assignees ?? [])
      .filter((a) => a.assignment_status !== "cancelled")
      .map((a) => {
        const emp = empMap.get(a.employee_profile_id);
        return {
          employee_profile_id: a.employee_profile_id,
          full_name: emp?.full_name ?? "Employee",
          employee_code: emp?.employee_code ?? "-",
        };
      }),
  }));

  const attendance: StaffAttendanceRow[] = (
    (attRes.data as Array<{
      id: string;
      outlet_id: string;
      employee_profile_id: string;
      work_date: string;
      check_in_at: string | null;
      check_out_at: string | null;
      attendance_status: StaffAttendanceRow["attendance_status"];
      correction_reason: string | null;
    }> | null) ?? []
  ).map((a) => {
    const emp = empMap.get(a.employee_profile_id);
    return {
      ...a,
      outlet_name: outletMap.get(a.outlet_id) ?? "Outlet",
      employee_name: emp?.full_name ?? "Employee",
      employee_code: emp?.employee_code ?? "-",
    };
  });

  const leaves: StaffLeaveRow[] = (
    (leaveRes.data as Array<{
      id: string;
      employee_profile_id: string;
      leave_type: StaffLeaveRow["leave_type"];
      start_date: string;
      end_date: string;
      reason: string;
      status: StaffLeaveRow["status"];
      rejection_reason: string | null;
      created_at: string;
    }> | null) ?? []
  ).map((l) => {
    const emp = empMap.get(l.employee_profile_id);
    return {
      ...l,
      employee_name: emp?.full_name ?? "Employee",
      employee_code: emp?.employee_code ?? "-",
    };
  });

  const activityLogs = (
    (activityRes.data as Array<{
      id: string;
      activity_type: string;
      employee_profile_id: string | null;
      actor_profile_id: string | null;
      created_at: string;
    }> | null) ?? []
  ).map((log) => ({
    id: log.id,
    activity_type: log.activity_type,
    employee_name: log.employee_profile_id
      ? empMap.get(log.employee_profile_id)?.full_name ?? null
      : null,
    actor_name: log.actor_profile_id
      ? empByProfile.get(log.actor_profile_id) ?? "Manager"
      : null,
    created_at: log.created_at,
  }));

  return {
    employees,
    invitations,
    shifts,
    attendance,
    leaves,
    customRoles: (rolesRes.data as CustomRoleRow[] | null) ?? [],
    activityLogs,
  };
}

export async function getMyEmployeePortalData(
  userId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      employee: null as EmployeeProfileRow | null,
      myShifts: [] as StaffShiftRow[],
      myAttendance: [] as StaffAttendanceRow[],
      myLeaves: [] as StaffLeaveRow[],
      notifications: [] as StaffNotificationRow[],
    };
  }

  const orgData = await getOrganisationStaffData(organisationId);
  const employee =
    orgData.employees.find((e) => e.profile_id === userId) ?? null;

  const [notifRes] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, event_type, title, message, action_url, is_read, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  if (!employee) {
    return {
      employee: null,
      myShifts: [],
      myAttendance: [],
      myLeaves: [],
      notifications: (notifRes.data as StaffNotificationRow[] | null) ?? [],
    };
  }

  return {
    employee,
    myShifts: orgData.shifts.filter((s) =>
      s.assignees.some((a) => a.employee_profile_id === employee.id)
    ),
    myAttendance: orgData.attendance.filter(
      (a) => a.employee_profile_id === employee.id
    ),
    myLeaves: orgData.leaves.filter(
      (l) => l.employee_profile_id === employee.id
    ),
    notifications: (notifRes.data as StaffNotificationRow[] | null) ?? [],
  };
}
