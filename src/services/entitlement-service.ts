import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface OrganisationEntitlements {
  hasSubscription: boolean;
  status: string;
  planName: string | null;
  maxOutlets: number;
  maxStaff: number;
  features: Record<string, boolean>;
}

export async function getOrganisationEntitlements(
  organisationId: string
): Promise<OrganisationEntitlements> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      hasSubscription: false,
      status: "none",
      planName: null,
      maxOutlets: 1,
      maxStaff: 10,
      features: {},
    };
  }

  const { data } = await supabase
    .from("organisation_subscriptions")
    .select(
      "subscription_status, plan:subscription_plans!organisation_subscriptions_plan_id_fkey(name, feature_entitlements, usage_limits)"
    )
    .eq("organisation_id", organisationId)
    .in("subscription_status", ["trialing", "active", "past_due"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) {
    return {
      hasSubscription: false,
      status: "none",
      planName: null,
      maxOutlets: 1,
      maxStaff: 10,
      features: { qr_ordering: true },
    };
  }

  const plan = (
    data as unknown as {
      subscription_status: string;
      plan: {
        name: string;
        feature_entitlements: Record<string, boolean>;
        usage_limits: { max_outlets?: number; max_staff?: number };
      } | null;
    }
  ).plan;

  return {
    hasSubscription: true,
    status: data.subscription_status,
    planName: plan?.name ?? null,
    maxOutlets: plan?.usage_limits?.max_outlets ?? 1,
    maxStaff: plan?.usage_limits?.max_staff ?? 10,
    features: plan?.feature_entitlements ?? {},
  };
}
