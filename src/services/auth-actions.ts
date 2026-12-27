"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACTIVE_ORG_COOKIE, getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  createOrganisationSchema,
  type CreateOrganisationInput,
} from "@/lib/validations/auth";

export async function switchActiveOrganisation(organisationId: string) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return { error: "Authentication required." };
  }

  const hasMembership =
    ctx.isPlatformAdmin ||
    ctx.memberships.some((m) => m.organisation_id === organisationId);

  if (!hasMembership) {
    return { error: "You do not have access to this organisation." };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE, organisationId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath("/overview");
  revalidatePath("/pending-approval");
  return { success: true };
}

export async function createOrganisationAction(input: CreateOrganisationInput) {
  const parsed = createOrganisationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid organisation details.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to create an organisation." };
  }

  const { data: orgId, error } = await supabase.rpc(
    "create_organisation_with_owner",
    {
      org_name: parsed.data.name,
      org_slug: parsed.data.slug,
      org_type: parsed.data.organisationType,
    }
  );

  if (error) {
    if (error.code === "23505") {
      return { error: "An organisation with that URL slug already exists." };
    }
    return { error: error.message };
  }

  if (typeof orgId === "string") {
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_ORG_COOKIE, orgId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  revalidatePath("/overview");
  revalidatePath("/onboarding");
  revalidatePath("/pending-approval");
  return { success: true, organisationId: orgId as string };
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_ORG_COOKIE);
  redirect("/login");
}
