"use server";

import { revalidatePath } from "next/cache";
import { assertPlatformAdmin } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  adminOnboardingReviewSchema,
  draftApplicationSchema,
  fullApplicationSubmitSchema,
  type AdminOnboardingReviewInput,
  type DraftApplicationInput,
  type FullApplicationSubmitInput,
} from "@/lib/validations/onboarding";
import { dispatchNotification } from "@/services/notification-service";

export async function saveOnboardingDraftAction(input: DraftApplicationInput) {
  const parsed = draftApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid draft data." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  const { applicationId, outlets, ...fields } = parsed.data;
  let targetAppId = applicationId;

  if (targetAppId) {
    const { error: updateErr } = await supabase
      .from("restaurant_applications")
      .update({
        ...fields,
        status: "draft",
      })
      .eq("id", targetAppId)
      .eq("applicant_user_id", user.id);

    if (updateErr) return { error: updateErr.message };
  } else {
    const { data: created, error: insertErr } = await supabase
      .from("restaurant_applications")
      .insert({
        ...fields,
        applicant_user_id: user.id,
        status: "draft",
      })
      .select("id")
      .single();

    if (insertErr || !created) {
      return { error: insertErr?.message ?? "Could not create draft." };
    }
    targetAppId = created.id;
  }

  // Sync outlets for this draft
  if (outlets.length > 0 && targetAppId) {
    await supabase
      .from("restaurant_application_outlets")
      .delete()
      .eq("application_id", targetAppId);

    const validOutlets = outlets
      .filter((o) => Boolean(o.outlet_name?.trim()))
      .map((o) => ({
        application_id: targetAppId!,
        outlet_name: o.outlet_name!.trim(),
        outlet_type: o.outlet_type?.trim() || "Dine-in Restaurant",
        phone: o.phone?.trim() || null,
        address: o.address?.trim() || "",
        city: o.city?.trim() || fields.city || "",
        opening_hours: o.opening_hours?.trim() || "09:00 AM - 11:00 PM",
        table_count: o.table_count ?? null,
      }));

    if (validOutlets.length > 0) {
      await supabase.from("restaurant_application_outlets").insert(validOutlets);
    }
  }

  revalidatePath("/onboarding/restaurant");
  revalidatePath("/dashboard/application");
  return { success: true, applicationId: targetAppId };
}

export async function submitRestaurantApplicationAction(
  input: FullApplicationSubmitInput
) {
  const parsed = fullApplicationSubmitSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Please complete all required fields.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  const { applicationId, outlets, ...fields } = parsed.data;
  const now = new Date().toISOString();
  let targetAppId = applicationId;

  if (targetAppId) {
    const { error: updateErr } = await supabase
      .from("restaurant_applications")
      .update({
        ...fields,
        status: "submitted",
        submitted_at: now,
      })
      .eq("id", targetAppId)
      .eq("applicant_user_id", user.id);

    if (updateErr) return { error: updateErr.message };
  } else {
    const { data: created, error: insertErr } = await supabase
      .from("restaurant_applications")
      .insert({
        ...fields,
        applicant_user_id: user.id,
        status: "submitted",
        submitted_at: now,
      })
      .select("id")
      .single();

    if (insertErr || !created) {
      return { error: insertErr?.message ?? "Could not submit application." };
    }
    targetAppId = created.id;
  }

  // Replace outlets atomically for this application
  await supabase
    .from("restaurant_application_outlets")
    .delete()
    .eq("application_id", targetAppId);

  const outletRows = outlets.map((o) => ({
    application_id: targetAppId!,
    outlet_name: o.outlet_name,
    outlet_type: o.outlet_type,
    phone: o.phone || null,
    address: o.address,
    city: o.city,
    opening_hours: o.opening_hours || "09:00 AM - 11:00 PM",
    table_count: o.table_count ?? null,
  }));

  const { error: outletsErr } = await supabase
    .from("restaurant_application_outlets")
    .insert(outletRows);

  if (outletsErr) return { error: outletsErr.message };

  await supabase.from("application_review_history").insert({
    application_id: targetAppId,
    actor_id: user.id,
    actor_role: "applicant",
    to_status: "submitted",
    note: "Application submitted for Weblyfy verification.",
  });

  await dispatchNotification({
    supabase,
    userId: user.id,
    recipientEmail: fields.owner_email,
    eventType: "application.submitted",
    title: "Application Submitted",
    message: `We have received your onboarding application for ${fields.display_name}. Our verification team will review it shortly.`,
    actionUrl: "/dashboard/application",
    metadata: { application_id: targetAppId },
  });

  revalidatePath("/onboarding/restaurant");
  revalidatePath("/dashboard/application");
  revalidatePath("/admin/applications");
  return { success: true, applicationId: targetAppId };
}

export async function resubmitApplicationAction(
  applicationId: string,
  applicantResponse: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  if (!applicantResponse.trim()) {
    return { error: "Please provide a response to the requested information." };
  }

  const { data: existing } = await supabase
    .from("restaurant_applications")
    .select("id, status, display_name, owner_email")
    .eq("id", applicationId)
    .eq("applicant_user_id", user.id)
    .single();

  if (!existing || existing.status !== "more_info_required") {
    return { error: "This application cannot be resubmitted right now." };
  }

  const { error: updateErr } = await supabase
    .from("restaurant_applications")
    .update({
      status: "submitted",
      applicant_response: applicantResponse.trim(),
      submitted_at: new Date().toISOString(),
    })
    .eq("id", applicationId)
    .eq("applicant_user_id", user.id);

  if (updateErr) return { error: updateErr.message };

  await supabase.from("application_review_history").insert({
    application_id: applicationId,
    actor_id: user.id,
    actor_role: "applicant",
    from_status: "more_info_required",
    to_status: "submitted",
    note: applicantResponse.trim(),
  });

  await dispatchNotification({
    supabase,
    userId: user.id,
    recipientEmail: existing.owner_email,
    eventType: "application.submitted",
    title: "Updated Application Resubmitted",
    message: `Your updated details for ${existing.display_name} have been resubmitted for review.`,
    actionUrl: "/dashboard/application",
    metadata: { application_id: applicationId },
  });

  revalidatePath("/dashboard/application");
  revalidatePath("/admin/applications");
  return { success: true };
}

export async function recordUploadedDocumentAction(params: {
  applicationId: string;
  documentType: string;
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  isRequired: boolean;
}) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  if (!params.storagePath.startsWith(`${user.id}/`)) {
    return { error: "Invalid storage path." };
  }

  const { data, error } = await supabase
    .from("restaurant_application_documents")
    .insert({
      application_id: params.applicationId,
      uploaded_by: user.id,
      document_type: params.documentType,
      file_name: params.fileName,
      storage_path: params.storagePath,
      mime_type: params.mimeType,
      file_size_bytes: params.fileSizeBytes,
      is_required: params.isRequired,
    })
    .select("*")
    .single();

  if (error) return { error: error.message };

  revalidatePath("/onboarding/restaurant");
  revalidatePath("/dashboard/application");
  return { success: true, document: data };
}

export async function deleteApplicationDocumentAction(documentId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  const { data: doc } = await supabase
    .from("restaurant_application_documents")
    .select("id, storage_path")
    .eq("id", documentId)
    .single();

  if (!doc) return { error: "Document not found." };

  const { error } = await supabase
    .from("restaurant_application_documents")
    .delete()
    .eq("id", documentId);

  if (error) return { error: error.message };

  await supabase.storage.from("application-documents").remove([doc.storage_path]);

  revalidatePath("/onboarding/restaurant");
  revalidatePath("/dashboard/application");
  return { success: true };
}

export async function getSignedDocumentUrlAction(documentId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  // RLS ensures only the owner or a platform admin can read this document row
  const { data: doc, error } = await supabase
    .from("restaurant_application_documents")
    .select("id, storage_path")
    .eq("id", documentId)
    .single();

  if (error || !doc) {
    return { error: "Document not found or access denied." };
  }

  const { data: signed, error: signErr } = await supabase.storage
    .from("application-documents")
    .createSignedUrl(doc.storage_path, 300);

  if (signErr || !signed) {
    return { error: signErr?.message ?? "Unable to generate signed URL." };
  }

  return { url: signed.signedUrl };
}

export async function adminReviewOnboardingAction(
  input: AdminOnboardingReviewInput
) {
  const parsed = adminOnboardingReviewSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid review input." };
  }

  const auth = await assertPlatformAdmin();
  if ("error" in auth) return { error: auth.error };

  const { supabase, userId, userEmail } = auth;
  const { applicationId, action, note } = parsed.data;

  if (action === "rejected" && !note?.trim()) {
    return { error: "A rejection reason is required." };
  }

  if (action === "more_info_required" && !note?.trim()) {
    return { error: "Please specify what additional information is required." };
  }

  // Atomic approval via PostgreSQL function
  if (action === "approved") {
    const { data: orgId, error: rpcErr } = await supabase.rpc(
      "approve_restaurant_application",
      {
        p_application_id: applicationId,
        p_review_notes: note?.trim() || null,
      }
    );

    if (rpcErr) return { error: rpcErr.message };

    revalidatePath("/admin");
    revalidatePath("/admin/applications");
    revalidatePath(`/admin/applications/${applicationId}`);
    revalidatePath("/admin/restaurants");
    revalidatePath("/admin/outlets");
    revalidatePath("/admin/activity");
    revalidatePath("/dashboard/application");
    return { success: true, organisationId: orgId as string };
  }

  const { data: appRow, error: fetchErr } = await supabase
    .from("restaurant_applications")
    .select("id, applicant_user_id, display_name, legal_business_name, owner_email, status")
    .eq("id", applicationId)
    .single();

  if (fetchErr || !appRow) {
    return { error: "Application not found." };
  }

  const updatePayload: Record<string, unknown> = {
    status: action,
    reviewed_by: userId,
    reviewed_at: new Date().toISOString(),
  };

  if (action === "rejected") {
    updatePayload.rejection_reason = note?.trim() ?? null;
  } else if (action === "more_info_required") {
    updatePayload.info_request_message = note?.trim() ?? null;
  } else if (note?.trim()) {
    updatePayload.review_notes = note.trim();
  }

  const { error: updateErr } = await supabase
    .from("restaurant_applications")
    .update(updatePayload)
    .eq("id", applicationId);

  if (updateErr) return { error: updateErr.message };

  await supabase.from("application_review_history").insert({
    application_id: applicationId,
    actor_id: userId,
    actor_role: "platform_super_admin",
    from_status: appRow.status,
    to_status: action,
    note: note?.trim() || null,
  });

  const label = appRow.display_name || appRow.legal_business_name;

  await supabase.from("platform_activity_logs").insert({
    actor_id: userId,
    actor_email: userEmail,
    action: `application.${action}`,
    target_type: "restaurant_application",
    target_id: applicationId,
    target_label: label,
    metadata: { note: note?.trim() || null },
  });

  const eventMap = {
    under_review: {
      eventType: "application.under_review" as const,
      title: "Application Under Review",
      message: `Your application for ${label} is now being reviewed by our team.`,
    },
    more_info_required: {
      eventType: "application.more_info_required" as const,
      title: "More Information Requested",
      message: `Please review the request for ${label}: ${note?.trim()}`,
    },
    rejected: {
      eventType: "application.rejected" as const,
      title: "Application Not Approved",
      message: `Your application for ${label} was rejected. Reason: ${note?.trim()}`,
    },
  }[action];

  await dispatchNotification({
    supabase,
    userId: appRow.applicant_user_id,
    recipientEmail: appRow.owner_email,
    eventType: eventMap.eventType,
    title: eventMap.title,
    message: eventMap.message,
    actionUrl: "/dashboard/application",
    metadata: { application_id: applicationId },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${applicationId}`);
  revalidatePath("/admin/activity");
  revalidatePath("/dashboard/application");
  return { success: true };
}

export async function markNotificationReadAction(notificationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase is not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required." };

  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", notificationId)
    .eq("user_id", user.id);

  revalidatePath("/dashboard/application");
  return { success: true };
}
