import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ROLE_PERMISSIONS, type Permission } from "@/constants/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  MembershipWithOrganisation,
  Organisation,
  PlatformRole,
  Profile,
  RestaurantOutlet,
} from "@/types/database";

export const ACTIVE_ORG_COOKIE = "weblyfy_active_org_id";
export const ACTIVE_OUTLET_COOKIE = "weblyfy_active_outlet_id";

export interface AuthContext {
  userId: string;
  email: string;
  profile: Profile | null;
  isPlatformAdmin: boolean;
  memberships: MembershipWithOrganisation[];
  activeMembership: MembershipWithOrganisation | null;
  activeOrganisation: Organisation | null;
  activeRole: PlatformRole | null;
  outlets: RestaurantOutlet[];
  activeOutlet: RestaurantOutlet | null;
}

export function hasPermission(
  role: PlatformRole | null,
  permission: Permission,
  isPlatformAdmin = false
): boolean {
  if (isPlatformAdmin) return true;
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export const getAuthContext = cache(async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  // Always verify user via Supabase Auth server, never trust client cookies alone.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const [profileRes, adminRes, membershipsRes, cookieStore] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("platform_admins")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select(
        `
        *,
        organisation:organisations (*)
      `
      )
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
    cookies(),
  ]);

  const profile = (profileRes.data as Profile | null) ?? null;
  const isPlatformAdmin = Boolean(adminRes.data);
  const rawMemberships =
    (membershipsRes.data as unknown as MembershipWithOrganisation[] | null) ?? [];
  const memberships = rawMemberships.filter((m) => Boolean(m.organisation));

  const cookieOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
  const activeMembership =
    memberships.find((m) => m.organisation_id === cookieOrgId) ??
    memberships[0] ??
    null;

  const activeOrganisation = activeMembership?.organisation ?? null;
  const activeRole: PlatformRole | null = isPlatformAdmin
    ? "platform_super_admin"
    : activeMembership?.role ?? null;

  let outlets: RestaurantOutlet[] = [];
  if (activeOrganisation) {
    const { data: outletsData } = await supabase
      .from("restaurant_outlets")
      .select("*")
      .eq("organisation_id", activeOrganisation.id)
      .order("created_at", { ascending: true });

    outlets = (outletsData as RestaurantOutlet[] | null) ?? [];
  }

  const cookieOutletId = cookieStore.get(ACTIVE_OUTLET_COOKIE)?.value;
  const activeOutlet =
    outlets.find((o) => o.id === cookieOutletId) ?? outlets[0] ?? null;

  return {
    userId: user.id,
    email: user.email ?? profile?.email ?? "",
    profile,
    isPlatformAdmin,
    memberships,
    activeMembership,
    activeOrganisation,
    activeRole,
    outlets,
    activeOutlet,
  };
});

export async function requireAuthContext(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  return ctx;
}

export function resolveLandingRoute(ctx: AuthContext): string {
  if (ctx.isPlatformAdmin && ctx.memberships.length === 0) {
    return "/admin";
  }

  if (ctx.memberships.length === 0) {
    return "/onboarding";
  }

  const orgStatus = ctx.activeOrganisation?.status;
  if (orgStatus === "pending" || orgStatus === "rejected" || orgStatus === "suspended") {
    return "/pending-approval";
  }

  if (orgStatus === "approved") {
    if (ctx.activeRole === "kitchen_staff") {
      return "/kitchen";
    }
    if (ctx.activeRole === "waiter") {
      return "/staff/floor";
    }
    if (ctx.activeRole === "cashier") {
      return "/pos";
    }
    if (ctx.activeOrganisation?.business_mode === "lite") {
      return "/dashboard/lite";
    }
    return "/dashboard";
  }

  return ctx.isPlatformAdmin ? "/admin" : "/dashboard";
}
