import { redirect } from "next/navigation";
import { getAuthContext, type AuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Membership,
  Organisation,
  OrganisationBranding,
  OutletBusinessHour,
  OutletSettings,
  Profile,
  RestaurantOutlet,
} from "@/types/database";

export async function requireApprovedOrganisation(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login?next=/dashboard");
  }

  if (ctx.memberships.length === 0) {
    redirect("/dashboard/application");
  }

  if (!ctx.activeOrganisation || ctx.activeOrganisation.status !== "approved") {
    redirect("/dashboard/application");
  }

  return ctx;
}

export async function getBusinessProfileData(organisationId: string): Promise<{
  organisation: Organisation | null;
  branding: OrganisationBranding | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { organisation: null, branding: null };

  const [orgRes, brandRes] = await Promise.all([
    supabase
      .from("organisations")
      .select("*")
      .eq("id", organisationId)
      .maybeSingle(),
    supabase
      .from("organisation_branding")
      .select("*")
      .eq("organisation_id", organisationId)
      .maybeSingle(),
  ]);

  return {
    organisation: (orgRes.data as Organisation | null) ?? null,
    branding: (brandRes.data as OrganisationBranding | null) ?? null,
  };
}

export async function getOutletDetailData(
  outletId: string,
  organisationId: string
): Promise<{
  outlet: RestaurantOutlet | null;
  hours: OutletBusinessHour[];
  settings: OutletSettings | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { outlet: null, hours: [], settings: null };

  const { data: outlet } = await supabase
    .from("restaurant_outlets")
    .select("*")
    .eq("id", outletId)
    .eq("organisation_id", organisationId)
    .maybeSingle();

  if (!outlet) {
    return { outlet: null, hours: [], settings: null };
  }

  const [hoursRes, settingsRes] = await Promise.all([
    supabase
      .from("outlet_business_hours")
      .select("*")
      .eq("outlet_id", outletId)
      .order("day_of_week", { ascending: true }),
    supabase
      .from("outlet_settings")
      .select("*")
      .eq("outlet_id", outletId)
      .maybeSingle(),
  ]);

  return {
    outlet: outlet as RestaurantOutlet,
    hours: (hoursRes.data as OutletBusinessHour[] | null) ?? [],
    settings: (settingsRes.data as OutletSettings | null) ?? null,
  };
}

export interface OrgMemberRow {
  id: string;
  user_id: string;
  role: Membership["role"];
  status: Membership["status"];
  created_at: string;
  profile: Pick<Profile, "full_name" | "email"> | null;
}

export async function getOrganisationMembers(
  organisationId: string
): Promise<OrgMemberRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("memberships")
    .select("id, user_id, role, status, created_at, profile:profiles(full_name, email)")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: true });

  return (data as unknown as OrgMemberRow[] | null) ?? [];
}
