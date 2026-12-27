"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { MANAGEMENT_ROLES, OWNER_ROLES, ROLE_LABELS } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  buildStaffInvitationEmailBody,
  sendStaffInvitationEmail,
} from "@/services/notification-service";
import {
  correctAttendanceSchema,
  createShiftSchema,
  customRoleSchema,
  inviteEmployeeSchema,
  reviewLeaveSchema,
  submitLeaveSchema,
  updateEmployeeSchema,
} from "@/lib/validations/staff";

async function requireManagerOrg() {
  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation || !ctx.activeMembership) {
    throw new Error("No active organisation selected.");
  }
  const isOwner =
    ctx.isPlatformAdmin || OWNER_ROLES.includes(ctx.activeMembership.role);
  const isManager =
    isOwner || MANAGEMENT_ROLES.includes(ctx.activeMembership.role);

  if (!isManager) {
    throw new Error("Only managers or owners can perform this action.");
  }
  return { ctx, isOwner, org: ctx.activeOrganisation };
}

export async function inviteEmployeeAction(input: unknown): Promise<{
  success?: boolean;
  inviteUrl?: string;
  gmailComposeUrl?: string;
  emailSent?: boolean;
  employeeId?: string;
  error?: string;
}> {
  const parsed = inviteEmployeeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid employee details." };
  }

  let org, ctx, isOwner;
  try {
    const res = await requireManagerOrg();
    org = res.org;
    ctx = res.ctx;
    isOwner = res.isOwner;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  if (OWNER_ROLES.includes(parsed.data.role) && !isOwner) {
    return { error: "Only an organisation owner can invite another owner." };
  }

  const validOutletIds = new Set(ctx.outlets.map((o) => o.id));
  for (const oid of parsed.data.outletIds) {
    if (!validOutletIds.has(oid)) {
      return { error: "One or more selected outlets do not belong to your organisation." };
    }
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const normalizedEmail = parsed.data.email.toLowerCase();

  // Check duplicate employee or pending invitation
  const { data: existingEmp } = await supabase
    .from("employee_profiles")
    .select("id, employment_status")
    .eq("organisation_id", org.id)
    .ilike("email", normalizedEmail)
    .maybeSingle();

  if (existingEmp) {
    return { error: "An employee with this email already exists in this organisation." };
  }

  const { data: emp, error: empErr } = await supabase
    .from("employee_profiles")
    .insert({
      organisation_id: org.id,
      full_name: parsed.data.fullName,
      email: normalizedEmail,
      phone: parsed.data.phone || null,
      emergency_contact: parsed.data.emergencyContact || null,
      employee_code: parsed.data.employeeCode,
      job_title: parsed.data.jobTitle,
      department: parsed.data.department,
      employment_type: parsed.data.employmentType,
      joining_date: parsed.data.joiningDate,
      salary_monthly: isOwner ? parsed.data.salaryMonthly ?? null : null,
      reporting_manager_id: parsed.data.reportingManagerId ?? null,
      employment_status: "invited",
    })
    .select("id")
    .single();

  if (empErr || !emp) {
    return { error: empErr?.message ?? "Could not create employee profile." };
  }

  const outletRows = parsed.data.outletIds.map((oid) => ({
    organisation_id: org.id,
    employee_profile_id: emp.id,
    outlet_id: oid,
    role: parsed.data.role,
    status: "active",
  }));

  const { error: oaErr } = await supabase
    .from("employee_outlet_assignments")
    .insert(outletRows);

  if (oaErr) {
    return { error: oaErr.message };
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

  const { error: invErr } = await supabase.from("staff_invitations").insert({
    organisation_id: org.id,
    employee_profile_id: emp.id,
    email: normalizedEmail,
    invited_role: parsed.data.role,
    invited_by: ctx.userId,
    token_hash: tokenHash,
  });

  if (invErr) {
    return { error: invErr.message };
  }

  await supabase.from("staff_activity_logs").insert({
    organisation_id: org.id,
    employee_profile_id: emp.id,
    actor_profile_id: ctx.userId,
    activity_type: "employee_invited",
    metadata: { email: normalizedEmail, role: parsed.data.role },
  });

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || `${proto}://${host}`;
  const invitePath = `/staff/accept-invite?token=${rawToken}`;
  const fullInviteUrl = `${origin.replace(/\/$/, "")}${invitePath}`;

  const outletNames = ctx.outlets
    .filter((o) => parsed.data.outletIds.includes(o.id))
    .map((o) => o.name);
  const roleLabel = ROLE_LABELS[parsed.data.role] ?? parsed.data.role;
  const inviterName = ctx.profile?.full_name || ctx.email;

  const emailRes = await sendStaffInvitationEmail({
    recipientEmail: normalizedEmail,
    recipientName: parsed.data.fullName,
    organisationName: org.name,
    roleLabel,
    outletNames,
    inviteUrl: fullInviteUrl,
    inviterName,
  });

  const { subject, textBody } = buildStaffInvitationEmailBody({
    recipientName: parsed.data.fullName,
    organisationName: org.name,
    roleLabel,
    outletNames,
    inviteUrl: fullInviteUrl,
    inviterName,
  });
  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(normalizedEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;

  revalidatePath("/dashboard/staff");
  return {
    success: true,
    employeeId: emp.id,
    inviteUrl: invitePath,
    gmailComposeUrl,
    emailSent: emailRes.emailSent,
  };
}

export async function acceptStaffInvitationAction(
  rawToken: string
): Promise<{ success?: boolean; error?: string }> {
  if (!rawToken || rawToken.trim().length < 16) {
    return { error: "Invalid invitation token." };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("accept_staff_invitation", {
    p_raw_token: rawToken.trim(),
  });
  if (error) return { error: error.message };

  revalidatePath("/staff");
  revalidatePath("/dashboard/staff");
  return { success: true };
}

export async function revokeStaffInvitationAction(
  invitationId: string
): Promise<{ success?: boolean; error?: string }> {
  let org;
  try {
    org = (await requireManagerOrg()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("staff_invitations")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .eq("organisation_id", org.id)
    .eq("status", "pending");

  if (error) return { error: error.message };
  revalidatePath("/dashboard/staff");
  return { success: true };
}

export async function updateEmployeeAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = updateEmployeeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid employee update." };
  }

  let org, ctx, isOwner;
  try {
    const res = await requireManagerOrg();
    org = res.org;
    ctx = res.ctx;
    isOwner = res.isOwner;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  if (OWNER_ROLES.includes(parsed.data.role) && !isOwner) {
    return { error: "Only owners can assign owner roles." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const updatePayload: Record<string, unknown> = {
    full_name: parsed.data.fullName,
    phone: parsed.data.phone || null,
    emergency_contact: parsed.data.emergencyContact || null,
    job_title: parsed.data.jobTitle,
    department: parsed.data.department,
    employment_type: parsed.data.employmentType,
  };
  if (isOwner && parsed.data.salaryMonthly !== undefined) {
    updatePayload.salary_monthly = parsed.data.salaryMonthly;
  }

  const { error: upErr } = await supabase
    .from("employee_profiles")
    .update(updatePayload)
    .eq("id", parsed.data.employeeId)
    .eq("organisation_id", org.id);

  if (upErr) return { error: upErr.message };

  // End previous outlet assignments and insert updated ones cleanly
  await supabase
    .from("employee_outlet_assignments")
    .update({ status: "ended", ended_at: new Date().toISOString() })
    .eq("employee_profile_id", parsed.data.employeeId)
    .eq("organisation_id", org.id)
    .eq("status", "active");

  const validOutletIds = parsed.data.outletIds.filter((oid) =>
    ctx.outlets.some((o) => o.id === oid)
  );
  if (validOutletIds.length > 0) {
    await supabase.from("employee_outlet_assignments").insert(
      validOutletIds.map((oid) => ({
        organisation_id: org.id,
        employee_profile_id: parsed.data.employeeId,
        outlet_id: oid,
        role: parsed.data.role,
        status: "active",
      }))
    );
  }

  await supabase.from("staff_activity_logs").insert({
    organisation_id: org.id,
    employee_profile_id: parsed.data.employeeId,
    actor_profile_id: ctx.userId,
    activity_type: "employee_updated",
  });

  revalidatePath("/dashboard/staff");
  revalidatePath(`/dashboard/staff/${parsed.data.employeeId}`);
  return { success: true };
}

export async function setEmployeeStatusAction(
  employeeId: string,
  nextStatus: "active" | "suspended" | "inactive"
): Promise<{ success?: boolean; error?: string }> {
  let org, ctx;
  try {
    const res = await requireManagerOrg();
    org = res.org;
    ctx = res.ctx;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: targetEmp } = await supabase
    .from("employee_profiles")
    .select("id, profile_id, membership_id")
    .eq("id", employeeId)
    .eq("organisation_id", org.id)
    .maybeSingle();

  if (!targetEmp) return { error: "Employee not found." };

  if (targetEmp.profile_id === ctx.userId && nextStatus !== "active") {
    return { error: "You cannot deactivate or suspend your own active access." };
  }

  const { error } = await supabase
    .from("employee_profiles")
    .update({ employment_status: nextStatus })
    .eq("id", employeeId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };

  if (targetEmp.membership_id) {
    await supabase
      .from("memberships")
      .update({ status: nextStatus === "active" ? "active" : "suspended" })
      .eq("id", targetEmp.membership_id);
  }

  await supabase.from("staff_activity_logs").insert({
    organisation_id: org.id,
    employee_profile_id: employeeId,
    actor_profile_id: ctx.userId,
    activity_type: `employee_${nextStatus}`,
  });

  revalidatePath("/dashboard/staff");
  revalidatePath(`/dashboard/staff/${employeeId}`);
  return { success: true };
}

export async function saveCustomRoleAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = customRoleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid role." };
  }

  let org;
  try {
    org = (await requireManagerOrg()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("custom_roles")
      .update({
        name: parsed.data.name,
        base_role: parsed.data.baseRole,
        permissions: parsed.data.permissions,
        description: parsed.data.description || null,
      })
      .eq("id", parsed.data.id)
      .eq("organisation_id", org.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("custom_roles").insert({
      organisation_id: org.id,
      name: parsed.data.name,
      base_role: parsed.data.baseRole,
      permissions: parsed.data.permissions,
      description: parsed.data.description || null,
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/dashboard/staff/roles");
  return { success: true };
}

export async function createShiftAction(
  input: unknown
): Promise<{ success?: boolean; warning?: string; error?: string }> {
  const parsed = createShiftSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid shift." };
  }

  const startMs = new Date(parsed.data.startAt).getTime();
  const endMs = new Date(parsed.data.endAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    return { error: "End time must be after start time." };
  }

  let org, ctx;
  try {
    const res = await requireManagerOrg();
    org = res.org;
    ctx = res.ctx;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  // Detect overlapping shift assignments for selected employees
  let overlapWarning: string | undefined;
  if (parsed.data.employeeIds.length > 0) {
    const { data: overlaps } = await supabase
      .from("staff_shift_assignments")
      .select("employee_profile_id, shift:staff_shifts!inner(start_at, end_at, status)")
      .in("employee_profile_id", parsed.data.employeeIds)
      .eq("shift.status", "scheduled")
      .lt("shift.start_at", parsed.data.endAt)
      .gt("shift.end_at", parsed.data.startAt);

    if (overlaps && overlaps.length > 0) {
      return {
        error:
          "One or more selected employees already have an overlapping scheduled shift.",
      };
    }
  }

  if (parsed.data.employeeIds.length < parsed.data.minStaffRequired) {
    overlapWarning = `Understaffed: ${parsed.data.employeeIds.length}/${parsed.data.minStaffRequired} assigned.`;
  }

  const { data: shift, error: sErr } = await supabase
    .from("staff_shifts")
    .insert({
      organisation_id: org.id,
      outlet_id: parsed.data.outletId,
      shift_name: parsed.data.shiftName,
      template_type: parsed.data.templateType,
      department: parsed.data.department,
      start_at: parsed.data.startAt,
      end_at: parsed.data.endAt,
      break_minutes: parsed.data.breakMinutes,
      min_staff_required: parsed.data.minStaffRequired,
      notes: parsed.data.notes || null,
      created_by: ctx.userId,
    })
    .select("id")
    .single();

  if (sErr || !shift) return { error: sErr?.message ?? "Failed to create shift." };

  if (parsed.data.employeeIds.length > 0) {
    await supabase.from("staff_shift_assignments").insert(
      parsed.data.employeeIds.map((eid) => ({
        shift_id: shift.id,
        employee_profile_id: eid,
      }))
    );

    const { data: empProfiles } = await supabase
      .from("employee_profiles")
      .select("profile_id")
      .in("id", parsed.data.employeeIds)
      .not("profile_id", "is", null);

    if (empProfiles && empProfiles.length > 0) {
      await supabase.from("notifications").insert(
        empProfiles.map((ep) => ({
          user_id: ep.profile_id!,
          event_type: "shift_assigned",
          title: "New Shift Assigned",
          message: `You were assigned to ${parsed.data.shiftName}.`,
          action_url: "/staff/shifts",
        }))
      );
    }
  }

  revalidatePath("/dashboard/staff/shifts");
  revalidatePath("/staff/shifts");
  return { success: true, warning: overlapWarning };
}

export async function cancelShiftAction(
  shiftId: string
): Promise<{ success?: boolean; error?: string }> {
  let org;
  try {
    org = (await requireManagerOrg()).org;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("staff_shifts")
    .update({ status: "cancelled" })
    .eq("id", shiftId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };
  revalidatePath("/dashboard/staff/shifts");
  revalidatePath("/staff/shifts");
  return { success: true };
}

export async function staffCheckInAction(
  outletId: string
): Promise<{ success?: boolean; status?: string; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data, error } = await supabase.rpc("staff_check_in", {
    p_outlet_id: outletId,
  });
  if (error) return { error: error.message };

  revalidatePath("/staff");
  revalidatePath("/staff/attendance");
  revalidatePath("/dashboard/staff/attendance");
  return {
    success: true,
    status: (data as { attendance_status?: string })?.attendance_status,
  };
}

export async function staffCheckOutAction(): Promise<{
  success?: boolean;
  error?: string;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("staff_check_out");
  if (error) return { error: error.message };

  revalidatePath("/staff");
  revalidatePath("/staff/attendance");
  revalidatePath("/dashboard/staff/attendance");
  return { success: true };
}

export async function correctAttendanceAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = correctAttendanceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid correction." };
  }

  let org, ctx;
  try {
    const res = await requireManagerOrg();
    org = res.org;
    ctx = res.ctx;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Unauthorized" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("staff_attendance")
    .update({
      attendance_status: parsed.data.attendanceStatus,
      correction_reason: parsed.data.correctionReason,
      corrected_by: ctx.userId,
      corrected_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.attendanceId)
    .eq("organisation_id", org.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/staff/attendance");
  revalidatePath("/staff/attendance");
  return { success: true };
}

export async function submitLeaveRequestAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = submitLeaveSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid leave request." };
  }

  const ctx = await requireAuthContext();
  if (!ctx.activeOrganisation) {
    return { error: "No active organisation." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { data: emp } = await supabase
    .from("employee_profiles")
    .select("id")
    .eq("organisation_id", ctx.activeOrganisation.id)
    .eq("profile_id", ctx.userId)
    .eq("employment_status", "active")
    .maybeSingle();

  if (!emp) {
    return { error: "Active employee profile not found for your account." };
  }

  const { error } = await supabase.from("staff_leave_requests").insert({
    organisation_id: ctx.activeOrganisation.id,
    employee_profile_id: emp.id,
    leave_type: parsed.data.leaveType,
    start_date: parsed.data.startDate,
    end_date: parsed.data.endDate,
    reason: parsed.data.reason,
  });

  if (error) return { error: error.message };

  revalidatePath("/staff/leave");
  revalidatePath("/dashboard/staff/leaves");
  return { success: true };
}

export async function cancelLeaveRequestAction(
  leaveId: string
): Promise<{ success?: boolean; error?: string }> {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase
    .from("staff_leave_requests")
    .update({ status: "cancelled" })
    .eq("id", leaveId)
    .eq("status", "pending");

  if (error) return { error: error.message };
  void ctx;
  revalidatePath("/staff/leave");
  revalidatePath("/dashboard/staff/leaves");
  return { success: true };
}

export async function reviewLeaveRequestAction(
  input: unknown
): Promise<{ success?: boolean; error?: string }> {
  const parsed = reviewLeaveSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid review." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Database not configured." };

  const { error } = await supabase.rpc("review_staff_leave", {
    p_leave_id: parsed.data.leaveId,
    p_decision: parsed.data.decision,
    p_rejection_reason: parsed.data.rejectionReason ?? null,
  });

  if (error) return { error: error.message };

  revalidatePath("/dashboard/staff/leaves");
  revalidatePath("/staff/leave");
  return { success: true };
}

export async function markNotificationReadAction(
  notificationId: string
): Promise<void> {
  const ctx = await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", ctx.userId);

  revalidatePath("/staff");
}
