import { DEMO_SUBSCRIPTIONS } from "@/constants/admin-demo";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Membership,
  Organisation,
  OrganisationApplication,
  PlatformActivityLog,
  PlatformSettings,
  Profile,
  RestaurantOutlet,
} from "@/types/database";

export interface AdminOrganisationRow {
  id: string;
  name: string;
  slug: string;
  organisation_type: Organisation["organisation_type"];
  business_mode: "lite" | "pro";
  business_type: string;
  status: Organisation["status"];
  created_at: string;
  ownerName: string;
  ownerEmail: string;
  outletCount: number;
  outlets: RestaurantOutlet[];
  subscriptionStatus: "Active" | "Trial" | "Pending Setup";
}

export interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  account_status: "active" | "suspended";
  created_at: string;
  isPlatformAdmin: boolean;
  memberships: {
    id: string;
    organisation_id: string;
    organisation_name: string;
    role: Membership["role"];
    status: Membership["status"];
  }[];
}

export async function getAdminOverviewData() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const [
    orgsRes,
    outletsRes,
    usersRes,
    appsRes,
    logsRes,
  ] = await Promise.all([
    supabase
      .from("organisations")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("restaurant_outlets").select("*"),
    supabase.from("profiles").select("id, full_name, email, created_at"),
    supabase
      .from("restaurant_applications")
      .select("id, legal_business_name, display_name, owner_full_name, owner_email, status, created_at")
      .neq("status", "draft")
      .order("created_at", { ascending: false }),
    supabase
      .from("platform_activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const organisations = (orgsRes.data as Organisation[] | null) ?? [];
  const outlets = (outletsRes.data as RestaurantOutlet[] | null) ?? [];
  const users = (usersRes.data as Profile[] | null) ?? [];
  const applications =
    (appsRes.data as
      | {
          id: string;
          legal_business_name: string;
          display_name: string;
          owner_full_name: string;
          owner_email: string;
          status: string;
          created_at: string;
        }[]
      | null) ?? [];
  const activityLogs = (logsRes.data as PlatformActivityLog[] | null) ?? [];

  const activeOutletsCount = outlets.filter(
    (o) => o.status === "active"
  ).length;
  const pendingApps = applications
    .filter(
      (a) =>
        a.status === "submitted" ||
        a.status === "under_review" ||
        a.status === "more_info_required"
    )
    .map((a) => ({
      id: a.id,
      business_name: a.display_name || a.legal_business_name,
      applicant_name: a.owner_full_name,
      email: a.owner_email,
      status: a.status,
    }));

  // Demo metrics for modules not yet backed by database tables (orders & billing)
  const demoMrrInr = DEMO_SUBSCRIPTIONS.filter(
    (s) => s.status === "Active"
  ).reduce((sum, s) => sum + s.amountInr, 0);

  return {
    liveStats: {
      totalRestaurants: organisations.length,
      activeOutlets: activeOutletsCount,
      totalOutlets: outlets.length,
      totalUsers: users.length,
      pendingApplications: pendingApps.length,
    },
    demoMetrics: {
      totalOrders: 13920,
      monthlyRecurringRevenueInr: demoMrrInr,
    },
    recentOrganisations: organisations.slice(0, 5),
    pendingApplications: pendingApps.slice(0, 5),
    recentActivity: activityLogs,
    topRestaurants: organisations.slice(0, 5).map((org) => ({
      id: org.id,
      name: org.name,
      type: org.organisation_type,
      status: org.status,
      outletCount: outlets.filter((o) => o.organisation_id === org.id).length,
    })),
  };
}

export async function getAdminOrganisations(): Promise<AdminOrganisationRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const [orgsRes, outletsRes, membershipsRes] = await Promise.all([
    supabase
      .from("organisations")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("restaurant_outlets").select("*"),
    supabase
      .from("memberships")
      .select("*, profile:profiles(full_name, email)")
      .in("role", ["hotel_owner", "restaurant_owner"]),
  ]);

  const organisations = (orgsRes.data as Organisation[] | null) ?? [];
  const outlets = (outletsRes.data as RestaurantOutlet[] | null) ?? [];
  const ownerMemberships =
    (membershipsRes.data as
      | (Membership & {
          profile: { full_name: string; email: string } | null;
        })[]
      | null) ?? [];

  return organisations.map((org) => {
    const orgOutlets = outlets.filter((o) => o.organisation_id === org.id);
    const owner = ownerMemberships.find((m) => m.organisation_id === org.id);

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      organisation_type: org.organisation_type,
      business_mode: org.business_mode === "lite" ? "lite" : "pro",
      business_type: org.business_type ?? org.organisation_type,
      status: org.status,
      created_at: org.created_at,
      ownerName: owner?.profile?.full_name || "Unassigned",
      ownerEmail: owner?.profile?.email || "—",
      outletCount: orgOutlets.length,
      outlets: orgOutlets,
      subscriptionStatus:
        org.status === "approved" ? "Active" : "Pending Setup",
    };
  });
}

export async function getAdminOutlets() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("restaurant_outlets")
    .select("*, organisation:organisations(name, organisation_type, status)")
    .order("created_at", { ascending: false });

  return (
    (data as
      | (RestaurantOutlet & {
          organisation: {
            name: string;
            organisation_type: Organisation["organisation_type"];
            status: Organisation["status"];
          } | null;
        })[]
      | null) ?? []
  );
}

export async function getAdminApplications(): Promise<
  OrganisationApplication[]
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("organisation_applications")
    .select("*")
    .order("created_at", { ascending: false });

  return (data as OrganisationApplication[] | null) ?? [];
}

export async function getAdminUsers(): Promise<AdminUserRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const [profilesRes, membershipsRes, adminsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("memberships")
      .select("*, organisation:organisations(name)"),
    supabase.from("platform_admins").select("user_id"),
  ]);

  const profiles = (profilesRes.data as Profile[] | null) ?? [];
  const memberships =
    (membershipsRes.data as
      | (Membership & { organisation: { name: string } | null })[]
      | null) ?? [];
  const adminIds = new Set(
    ((adminsRes.data as { user_id: string }[] | null) ?? []).map(
      (a) => a.user_id
    )
  );

  return profiles.map((p) => ({
    id: p.id,
    full_name: p.full_name || p.email.split("@")[0] || "User",
    email: p.email,
    phone: p.phone,
    account_status: p.account_status ?? "active",
    created_at: p.created_at,
    isPlatformAdmin: adminIds.has(p.id),
    memberships: memberships
      .filter((m) => m.user_id === p.id)
      .map((m) => ({
        id: m.id,
        organisation_id: m.organisation_id,
        organisation_name: m.organisation?.name ?? "Unknown",
        role: m.role,
        status: m.status,
      })),
  }));
}

export async function getAdminActivityLogs(): Promise<PlatformActivityLog[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("platform_activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  return (data as PlatformActivityLog[] | null) ?? [];
}

export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("platform_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  return (data as PlatformSettings | null) ?? null;
}
