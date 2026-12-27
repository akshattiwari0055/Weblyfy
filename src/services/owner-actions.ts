"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { MANAGEMENT_ROLES, OWNER_ROLES } from "@/constants/roles";
import { ACTIVE_OUTLET_COOKIE, getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  businessProfileSchema,
  createOutletSchema,
  inviteMemberSchema,
  outletBrandingSchema,
  outletHoursPayloadSchema,
  outletPreferencesSchema,
  updateOutletGeneralSchema,
  type BusinessProfileInput,
  type CreateOutletInput,
  type InviteMemberInput,
  type OutletBrandingInput,
  type OutletHoursPayload,
  type OutletPreferencesInput,
  type UpdateOutletGeneralInput,
} from "@/lib/validations/owner";

async function requireOrgManagerContext(requireOwner = false) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.activeOrganisation || !ctx.activeMembership) {
    return { error: "Authorised organisation membership required." as const };
  }

  if (ctx.activeOrganisation.status !== "approved") {
    return { error: "Organisation must be approved first." as const };
  }

  const allowed = requireOwner ? OWNER_ROLES : MANAGEMENT_ROLES;
  if (!ctx.isPlatformAdmin && !allowed.includes(ctx.activeMembership.role)) {
    return { error: "Insufficient permissions for this action." as const };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Supabase is not configured." as const };
  }

  return {
    supabase,
    ctx,
    organisationId: ctx.activeOrganisation.id,
  };
}

async function verifyOutletOwnership(
  outletId: string,
  organisationId: string
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { data } = await supabase
    .from("restaurant_outlets")
    .select("id")
    .eq("id", outletId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  return Boolean(data);
}

export async function switchActiveOutletAction(outletId: string) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.activeOrganisation) {
    return { error: "No active organisation." };
  }

  const belongsToOrg = ctx.outlets.some((o) => o.id === outletId);
  if (!belongsToOrg) {
    return { error: "Outlet does not belong to your active organisation." };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_OUTLET_COOKIE, outletId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateBusinessProfileAction(input: BusinessProfileInput) {
  const parsed = businessProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid business data." };
  }

  const auth = await requireOrgManagerContext(false);
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;
  const {
    logo_url,
    cover_image_url,
    primary_color,
    secondary_color,
    instagram_url,
    facebook_url,
    twitter_url,
    ...orgFields
  } = parsed.data;

  const { error: orgErr } = await supabase
    .from("organisations")
    .update({
      ...orgFields,
      email: orgFields.email || null,
      logo_url: logo_url ?? null,
    })
    .eq("id", organisationId);

  if (orgErr) return { error: orgErr.message };

  const { error: brandErr } = await supabase
    .from("organisation_branding")
    .upsert(
      {
        organisation_id: organisationId,
        logo_url: logo_url ?? null,
        cover_image_url: cover_image_url ?? null,
        primary_color,
        secondary_color,
        instagram_url: instagram_url || null,
        facebook_url: facebook_url || null,
        twitter_url: twitter_url || null,
      },
      { onConflict: "organisation_id" }
    );

  if (brandErr) return { error: brandErr.message };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/business");
  return { success: true };
}

export async function createOutletAction(input: CreateOutletInput) {
  const parsed = createOutletSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid outlet details." };
  }

  const auth = await requireOrgManagerContext(true);
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;
  const baseSlug =
    parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "outlet";
  const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const { data: created, error } = await supabase
    .from("restaurant_outlets")
    .insert({
      organisation_id: organisationId,
      name: parsed.data.name,
      slug: uniqueSlug,
      outlet_type: parsed.data.outlet_type,
      description: parsed.data.description || null,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      address: parsed.data.address,
      city: parsed.data.city,
      state: parsed.data.state,
      country: auth.ctx.activeOrganisation?.country || "India",
      postal_code: parsed.data.postal_code,
      timezone: "Asia/Kolkata",
      opening_hours_summary:
        parsed.data.opening_hours_summary || "09:00 AM - 11:00 PM",
      table_count: parsed.data.table_count,
      cover_image_url: parsed.data.cover_image_url || null,
      status: "active",
    })
    .select("id")
    .single();

  if (error || !created) {
    return { error: error?.message ?? "Failed to create outlet." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/outlets");
  return { success: true, outletId: created.id };
}

export async function toggleOutletStatusAction(
  outletId: string,
  nextStatus: "active" | "inactive"
) {
  const auth = await requireOrgManagerContext(false);
  if ("error" in auth) return { error: auth.error };

  const owned = await verifyOutletOwnership(outletId, auth.organisationId);
  if (!owned) return { error: "Outlet not found in your organisation." };

  const { error } = await auth.supabase
    .from("restaurant_outlets")
    .update({ status: nextStatus })
    .eq("id", outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/outlets");
  revalidatePath(`/dashboard/outlets/${outletId}`);
  return { success: true };
}

export async function updateOutletGeneralAction(
  outletId: string,
  input: UpdateOutletGeneralInput
) {
  const parsed = updateOutletGeneralSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid details." };
  }

  const auth = await requireOrgManagerContext(false);
  if ("error" in auth) return { error: auth.error };

  const owned = await verifyOutletOwnership(outletId, auth.organisationId);
  if (!owned) return { error: "Outlet not found in your organisation." };

  const { error } = await auth.supabase
    .from("restaurant_outlets")
    .update({
      ...parsed.data,
      email: parsed.data.email || null,
    })
    .eq("id", outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/outlets");
  revalidatePath(`/dashboard/outlets/${outletId}`);
  return { success: true };
}

export async function updateOutletHoursAction(
  outletId: string,
  payload: OutletHoursPayload
) {
  const parsed = outletHoursPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid hours." };
  }

  const auth = await requireOrgManagerContext(false);
  if ("error" in auth) return { error: auth.error };

  const owned = await verifyOutletOwnership(outletId, auth.organisationId);
  if (!owned) return { error: "Outlet not found in your organisation." };

  for (const day of parsed.data.days) {
    const { error } = await auth.supabase
      .from("outlet_business_hours")
      .upsert(
        {
          outlet_id: outletId,
          day_of_week: day.day_of_week,
          is_open: day.is_open,
          slots: day.slots,
        },
        { onConflict: "outlet_id,day_of_week" }
      );
    if (error) return { error: error.message };
  }

  await auth.supabase
    .from("outlet_settings")
    .upsert(
      {
        outlet_id: outletId,
        special_closed_dates: parsed.data.special_closed_dates,
      },
      { onConflict: "outlet_id" }
    );

  revalidatePath(`/dashboard/outlets/${outletId}`);
  return { success: true };
}

export async function updateOutletPreferencesAction(
  outletId: string,
  input: OutletPreferencesInput
) {
  const parsed = outletPreferencesSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid preferences." };
  }

  const auth = await requireOrgManagerContext(false);
  if ("error" in auth) return { error: auth.error };

  const owned = await verifyOutletOwnership(outletId, auth.organisationId);
  if (!owned) return { error: "Outlet not found in your organisation." };

  const { error } = await auth.supabase
    .from("outlet_settings")
    .upsert(
      {
        outlet_id: outletId,
        ...parsed.data,
      },
      { onConflict: "outlet_id" }
    );

  if (error) return { error: error.message };

  await auth.supabase
    .from("restaurant_outlets")
    .update({ timezone: parsed.data.timezone })
    .eq("id", outletId)
    .eq("organisation_id", auth.organisationId);

  revalidatePath(`/dashboard/outlets/${outletId}`);
  return { success: true };
}

export async function updateOutletBrandingAction(
  outletId: string,
  input: OutletBrandingInput
) {
  const parsed = outletBrandingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid branding." };
  }

  const auth = await requireOrgManagerContext(false);
  if ("error" in auth) return { error: auth.error };

  const owned = await verifyOutletOwnership(outletId, auth.organisationId);
  if (!owned) return { error: "Outlet not found in your organisation." };

  const { error } = await auth.supabase
    .from("restaurant_outlets")
    .update(parsed.data)
    .eq("id", outletId)
    .eq("organisation_id", auth.organisationId);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/outlets");
  revalidatePath(`/dashboard/outlets/${outletId}`);
  return { success: true };
}

export async function addOrganisationMemberByEmailAction(
  input: InviteMemberInput
) {
  const parsed = inviteMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid member details." };
  }

  const auth = await requireOrgManagerContext(true);
  if ("error" in auth) return { error: auth.error };

  const { supabase, organisationId } = auth;

  // Look up existing registered profile by email
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("id, email")
    .ilike("email", parsed.data.email)
    .maybeSingle();

  if (!targetProfile) {
    return {
      error:
        "No Weblyfy account found with that email. Ask the user to register first.",
    };
  }

  const { error } = await supabase.from("memberships").insert({
    user_id: targetProfile.id,
    organisation_id: organisationId,
    role: parsed.data.role,
    status: "active",
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "This user is already a member of your organisation." };
    }
    return { error: error.message };
  }

  revalidatePath("/dashboard/settings");
  return { success: true };
}
