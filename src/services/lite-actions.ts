"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  ACTIVE_ORG_COOKIE,
  ACTIVE_OUTLET_COOKIE,
  requireAuthContext,
} from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { liteRegistrationSchema } from "@/lib/validations/lite";

export async function createLiteBusinessAction(input: unknown): Promise<{
  success?: boolean;
  organisationId?: string;
  slug?: string;
  error?: string;
}> {
  const parsed = liteRegistrationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check your business details." };
  }

  await requireAuthContext();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Database connection is not configured." };
  }

  const { data, error } = await supabase.rpc("create_lite_business_onboarding", {
    p_business_name: parsed.data.businessName,
    p_owner_name: parsed.data.ownerName,
    p_phone: parsed.data.phone,
    p_email: parsed.data.email,
    p_business_type: parsed.data.businessType,
    p_interaction_mode: parsed.data.interactionMode,
    p_description: parsed.data.description || null,
    p_address: parsed.data.address,
    p_city: parsed.data.city,
    p_postal_code: parsed.data.postalCode,
    p_logo_url: parsed.data.logoUrl || null,
    p_hours: parsed.data.hours,
  });

  if (error || !data) {
    return { error: error?.message ?? "Unable to create your business." };
  }

  const res = data as {
    organisation_id: string;
    slug: string;
    outlet_id: string;
  };

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE, res.organisation_id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });
  cookieStore.set(ACTIVE_OUTLET_COOKIE, res.outlet_id, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });

  revalidatePath("/dashboard/lite");
  revalidatePath("/overview");
  return {
    success: true,
    organisationId: res.organisation_id,
    slug: res.slug,
  };
}
