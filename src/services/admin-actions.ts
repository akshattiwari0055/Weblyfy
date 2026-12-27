"use server";

import { revalidatePath } from "next/cache";
import { assertPlatformAdmin } from "@/lib/auth/admin";
import {
  platformSettingsSchema,
  reviewApplicationSchema,
  toggleOrganisationStatusSchema,
  toggleUserStatusSchema,
  type PlatformSettingsInput,
  type ReviewApplicationInput,
  type ToggleOrganisationStatusInput,
  type ToggleUserStatusInput,
} from "@/lib/validations/admin";

export async function reviewApplicationAction(input: ReviewApplicationInput) {
  const parsed = reviewApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid review payload.",
    };
  }

  const auth = await assertPlatformAdmin();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const { supabase, userId, userEmail } = auth;
  const { applicationId, decision, internalNotes } = parsed.data;

  const { data: appRow, error: fetchError } = await supabase
    .from("organisation_applications")
    .select("id, organisation_id, business_name")
    .eq("id", applicationId)
    .single();

  if (fetchError || !appRow) {
    return { error: "Application not found." };
  }

  const now = new Date().toISOString();
  const { error: updateAppError } = await supabase
    .from("organisation_applications")
    .update({
      status: decision,
      internal_notes: internalNotes ?? null,
      reviewed_by: userId,
      reviewed_at: now,
    })
    .eq("id", applicationId);

  if (updateAppError) {
    return { error: updateAppError.message };
  }

  if (
    appRow.organisation_id &&
    (decision === "approved" || decision === "rejected")
  ) {
    const { error: updateOrgError } = await supabase
      .from("organisations")
      .update({ status: decision })
      .eq("id", appRow.organisation_id);

    if (updateOrgError) {
      return { error: updateOrgError.message };
    }
  }

  await supabase.from("platform_activity_logs").insert({
    actor_id: userId,
    actor_email: userEmail,
    action: `application.${decision}`,
    target_type: "application",
    target_id: applicationId,
    target_label: appRow.business_name,
    metadata: {
      organisation_id: appRow.organisation_id,
      decision,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath("/admin/restaurants");
  revalidatePath("/admin/activity");
  return { success: true };
}

export async function updateOrganisationStatusAction(
  input: ToggleOrganisationStatusInput
) {
  const parsed = toggleOrganisationStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid request.",
    };
  }

  const auth = await assertPlatformAdmin();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const { supabase, userId, userEmail } = auth;
  const { organisationId, status } = parsed.data;

  const { data: org, error: updateError } = await supabase
    .from("organisations")
    .update({ status })
    .eq("id", organisationId)
    .select("id, name")
    .single();

  if (updateError || !org) {
    return { error: updateError?.message ?? "Unable to update organisation." };
  }

  await supabase.from("platform_activity_logs").insert({
    actor_id: userId,
    actor_email: userEmail,
    action:
      status === "approved"
        ? "organisation.activated"
        : "organisation.suspended",
    target_type: "organisation",
    target_id: org.id,
    target_label: org.name,
    metadata: { status },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/restaurants");
  revalidatePath("/admin/activity");
  return { success: true };
}

export async function updateUserAccountStatusAction(
  input: ToggleUserStatusInput
) {
  const parsed = toggleUserStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid request.",
    };
  }

  const auth = await assertPlatformAdmin();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const { supabase, userId: actorId, userEmail } = auth;
  const { userId, accountStatus } = parsed.data;

  if (userId === actorId && accountStatus === "suspended") {
    return { error: "You cannot suspend your own Super Admin account." };
  }

  const { data: profile, error: updateError } = await supabase
    .from("profiles")
    .update({ account_status: accountStatus })
    .eq("id", userId)
    .select("id, email, full_name")
    .single();

  if (updateError || !profile) {
    return { error: updateError?.message ?? "Unable to update user status." };
  }

  await supabase.from("platform_activity_logs").insert({
    actor_id: actorId,
    actor_email: userEmail,
    action:
      accountStatus === "suspended" ? "user.suspended" : "user.reactivated",
    target_type: "user",
    target_id: profile.id,
    target_label: profile.email,
    metadata: { account_status: accountStatus },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/activity");
  return { success: true };
}

export async function updatePlatformSettingsAction(
  input: PlatformSettingsInput
) {
  const parsed = platformSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid settings values.",
    };
  }

  const auth = await assertPlatformAdmin();
  if ("error" in auth) {
    return { error: auth.error };
  }

  const { supabase, userId, userEmail } = auth;

  const { error: updateError } = await supabase
    .from("platform_settings")
    .update({
      ...parsed.data,
      updated_by: userId,
    })
    .eq("id", 1);

  if (updateError) {
    return { error: updateError.message };
  }

  await supabase.from("platform_activity_logs").insert({
    actor_id: userId,
    actor_email: userEmail,
    action: "settings.updated",
    target_type: "settings",
    target_id: "1",
    target_label: parsed.data.platform_name,
    metadata: {
      default_currency: parsed.data.default_currency,
      maintenance_mode: parsed.data.maintenance_mode,
    },
  });

  revalidatePath("/admin/settings");
  revalidatePath("/admin/activity");
  return { success: true };
}
