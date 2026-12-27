import { z } from "zod";

export const inviteEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().max(25).optional(),
  emergencyContact: z.string().trim().max(120).optional(),
  employeeCode: z.string().trim().min(2, "Employee ID is required").max(30),
  jobTitle: z.string().trim().min(2, "Job title is required").max(80),
  department: z.string().trim().min(2).max(60),
  employmentType: z.enum([
    "full_time",
    "part_time",
    "contract",
    "temporary",
    "intern",
  ]),
  joiningDate: z.string().min(4),
  salaryMonthly: z.number().min(0).nullable().optional(),
  role: z.enum([
    "hotel_owner",
    "restaurant_owner",
    "restaurant_manager",
    "kitchen_staff",
    "waiter",
    "cashier",
  ]),
  outletIds: z.array(z.string().uuid()).min(1, "Assign at least one outlet"),
  reportingManagerId: z.string().uuid().nullable().optional(),
});

export const updateEmployeeSchema = z.object({
  employeeId: z.string().uuid(),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(25).optional(),
  emergencyContact: z.string().trim().max(120).optional(),
  jobTitle: z.string().trim().min(2).max(80),
  department: z.string().trim().min(2).max(60),
  employmentType: z.enum([
    "full_time",
    "part_time",
    "contract",
    "temporary",
    "intern",
  ]),
  salaryMonthly: z.number().min(0).nullable().optional(),
  role: z.enum([
    "hotel_owner",
    "restaurant_owner",
    "restaurant_manager",
    "kitchen_staff",
    "waiter",
    "cashier",
  ]),
  outletIds: z.array(z.string().uuid()).min(1),
});

export const customRoleSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Role name is required").max(60),
  baseRole: z.enum([
    "restaurant_manager",
    "kitchen_staff",
    "waiter",
    "cashier",
  ]),
  permissions: z.array(z.string()),
  description: z.string().trim().max(200).optional(),
});

export const createShiftSchema = z.object({
  outletId: z.string().uuid("Select an outlet"),
  shiftName: z.string().trim().min(2, "Shift name is required").max(80),
  templateType: z.enum(["morning", "afternoon", "evening", "night", "custom"]),
  department: z.string().trim().min(2).max(60),
  startAt: z.string().min(8),
  endAt: z.string().min(8),
  breakMinutes: z.number().int().min(0).max(240),
  minStaffRequired: z.number().int().min(1).max(100),
  employeeIds: z.array(z.string().uuid()).default([]),
  notes: z.string().trim().max(300).optional(),
});

export const correctAttendanceSchema = z.object({
  attendanceId: z.string().uuid(),
  attendanceStatus: z.enum([
    "present",
    "late",
    "absent",
    "half_day",
    "on_leave",
    "incomplete",
  ]),
  correctionReason: z
    .string()
    .trim()
    .min(3, "Correction reason is required")
    .max(250),
});

export const submitLeaveSchema = z
  .object({
    leaveType: z.enum(["casual", "sick", "earned", "unpaid", "other"]),
    startDate: z.string().min(8),
    endDate: z.string().min(8),
    reason: z.string().trim().min(3, "Please provide a reason").max(400),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const reviewLeaveSchema = z.object({
  leaveId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().trim().max(300).optional(),
});
