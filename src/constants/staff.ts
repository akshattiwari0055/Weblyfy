import type { OrganisationRole } from "@/types/database";

export type EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "temporary"
  | "intern";

export type EmploymentStatus =
  | "invited"
  | "active"
  | "on_leave"
  | "suspended"
  | "inactive";

export type LeaveType = "casual" | "sick" | "earned" | "unpaid" | "other";

export type ShiftTemplateType =
  | "morning"
  | "afternoon"
  | "evening"
  | "night"
  | "custom";

export const EMPLOYMENT_TYPE_OPTIONS: Array<{
  value: EmploymentType;
  label: string;
}> = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "temporary", label: "Temporary" },
  { value: "intern", label: "Intern" },
];

export const LEAVE_TYPE_OPTIONS: Array<{ value: LeaveType; label: string }> = [
  { value: "casual", label: "Casual Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "earned", label: "Earned Leave" },
  { value: "unpaid", label: "Unpaid Leave" },
  { value: "other", label: "Other" },
];

export const SHIFT_TEMPLATES: Array<{
  value: ShiftTemplateType;
  label: string;
  defaultStart: string;
  defaultEnd: string;
}> = [
  {
    value: "morning",
    label: "Morning Shift",
    defaultStart: "07:00",
    defaultEnd: "15:00",
  },
  {
    value: "afternoon",
    label: "Afternoon Shift",
    defaultStart: "12:00",
    defaultEnd: "20:00",
  },
  {
    value: "evening",
    label: "Evening Shift",
    defaultStart: "16:00",
    defaultEnd: "23:59",
  },
  {
    value: "night",
    label: "Night Shift (Overnight)",
    defaultStart: "22:00",
    defaultEnd: "06:00",
  },
  {
    value: "custom",
    label: "Custom Shift",
    defaultStart: "09:00",
    defaultEnd: "18:00",
  },
];

export const DEPARTMENT_OPTIONS = [
  "Operations",
  "Front of House",
  "Kitchen",
  "Bar & Beverage",
  "Bakery & Dessert",
  "Cashier & Billing",
  "Management",
];

export const PERMISSION_GROUPS = [
  "Dashboard",
  "Organisation",
  "Outlets",
  "Staff",
  "Menus",
  "Tables",
  "Floor Operations",
  "Orders",
  "Kitchen",
  "Billing",
  "Analytics",
  "Settings",
] as const;

export interface EmployeeOutletSummary {
  id: string;
  outlet_id: string;
  outlet_name: string;
  role: OrganisationRole;
}

export interface EmployeeProfileRow {
  id: string;
  organisation_id: string;
  profile_id: string | null;
  membership_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  employee_code: string;
  job_title: string;
  department: string;
  employment_type: EmploymentType;
  joining_date: string;
  employment_status: EmploymentStatus;
  reporting_manager_id: string | null;
  custom_role_id: string | null;
  emergency_contact: string | null;
  salary_monthly: number | null;
  created_at: string;
  outlets: EmployeeOutletSummary[];
  primary_role: OrganisationRole | null;
}

export interface StaffInvitationRow {
  id: string;
  employee_profile_id: string;
  employee_name: string;
  email: string;
  invited_role: OrganisationRole;
  status: "pending" | "accepted" | "revoked" | "expired";
  expires_at: string;
  created_at: string;
}

export interface CustomRoleRow {
  id: string;
  name: string;
  base_role: OrganisationRole;
  permissions: string[];
  description: string | null;
  is_active: boolean;
}

export interface StaffShiftRow {
  id: string;
  outlet_id: string;
  outlet_name: string;
  shift_name: string;
  template_type: ShiftTemplateType;
  department: string;
  start_at: string;
  end_at: string;
  break_minutes: number;
  min_staff_required: number;
  notes: string | null;
  status: "scheduled" | "cancelled" | "completed";
  assignees: Array<{
    employee_profile_id: string;
    full_name: string;
    employee_code: string;
  }>;
}

export interface StaffAttendanceRow {
  id: string;
  outlet_id: string;
  outlet_name: string;
  employee_profile_id: string;
  employee_name: string;
  employee_code: string;
  work_date: string;
  check_in_at: string | null;
  check_out_at: string | null;
  attendance_status:
    | "present"
    | "late"
    | "absent"
    | "half_day"
    | "on_leave"
    | "incomplete";
  correction_reason: string | null;
}

export interface StaffLeaveRow {
  id: string;
  employee_profile_id: string;
  employee_name: string;
  employee_code: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  rejection_reason: string | null;
  created_at: string;
}

export interface StaffNotificationRow {
  id: string;
  event_type: string;
  title: string;
  message: string;
  action_url: string | null;
  is_read: boolean;
  created_at: string;
}
