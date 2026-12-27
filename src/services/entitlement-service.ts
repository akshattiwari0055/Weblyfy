import { createSupabaseServerClient } from "@/lib/supabase/server";

export type FeatureEntitlementKey =
  | "can_manage_tables"
  | "can_use_kitchen_display"
  | "can_use_pos"
  | "can_manage_inventory"
  | "can_use_advanced_crm"
  | "can_manage_multiple_outlets"
  | "can_view_advanced_analytics"
  | "qr_ordering";

export interface OrganisationEntitlements {
  hasSubscription: boolean;
  status: string;
  planName: string | null;
  businessMode: "lite" | "pro";
  maxOutlets: number;
  maxStaff: number;
  features: Record<string, boolean>;
}

export function resolveEffectiveFeatures(params: {
  businessMode: "lite" | "pro";
  planFeatures?: Record<string, boolean>;
  maxOutlets?: number;
}): Record<FeatureEntitlementKey, boolean> {
  const pf = params.planFeatures ?? {};
  const isPro = params.businessMode === "pro";

  return {
    qr_ordering: true,
    can_manage_tables: Boolean(pf.can_manage_tables ?? pf.tables ?? isPro),
    can_use_kitchen_display: Boolean(pf.can_use_kitchen_display ?? pf.kds ?? isPro),
    can_use_pos: Boolean(pf.can_use_pos ?? pf.pos ?? isPro),
    can_manage_inventory: Boolean(pf.can_manage_inventory ?? pf.inventory ?? isPro),
    can_use_advanced_crm: Boolean(pf.can_use_advanced_crm ?? pf.crm ?? isPro),
    can_manage_multiple_outlets: Boolean(
      pf.can_manage_multiple_outlets ?? ((params.maxOutlets ?? 1) > 1 || isPro)
    ),
    can_view_advanced_analytics: Boolean(
      pf.can_view_advanced_analytics ?? pf.analytics ?? isPro
    ),
  };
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
      businessMode: "pro",
      maxOutlets: 1,
      maxStaff: 10,
      features: resolveEffectiveFeatures({ businessMode: "pro" }),
    };
  }

  const [orgRes, subRes] = await Promise.all([
    supabase
      .from("organisations")
      .select("business_mode")
      .eq("id", organisationId)
      .maybeSingle(),
    supabase
      .from("organisation_subscriptions")
      .select(
        "subscription_status, plan:subscription_plans!organisation_subscriptions_plan_id_fkey(name, feature_entitlements, usage_limits)"
      )
      .eq("organisation_id", organisationId)
      .in("subscription_status", ["trialing", "active", "past_due"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const businessMode: "lite" | "pro" =
    orgRes.data?.business_mode === "lite" ? "lite" : "pro";

  if (!subRes.data) {
    return {
      hasSubscription: false,
      status: "none",
      planName: null,
      businessMode,
      maxOutlets: 1,
      maxStaff: 10,
      features: resolveEffectiveFeatures({ businessMode }),
    };
  }

  const plan = (
    subRes.data as unknown as {
      subscription_status: string;
      plan: {
        name: string;
        feature_entitlements: Record<string, boolean>;
        usage_limits: { max_outlets?: number; max_staff?: number };
      } | null;
    }
  ).plan;

  const maxOutlets = plan?.usage_limits?.max_outlets ?? 1;
  const effective = resolveEffectiveFeatures({
    businessMode,
    planFeatures: plan?.feature_entitlements,
    maxOutlets,
  });

  return {
    hasSubscription: true,
    status: subRes.data.subscription_status,
    planName: plan?.name ?? null,
    businessMode,
    maxOutlets,
    maxStaff: plan?.usage_limits?.max_staff ?? 10,
    features: {
      ...(plan?.feature_entitlements ?? {}),
      ...effective,
    },
  };
}

export async function requireOrganisationEntitlement(
  organisationId: string,
  feature: FeatureEntitlementKey
): Promise<OrganisationEntitlements> {
  const ent = await getOrganisationEntitlements(organisationId);
  if (!ent.features[feature]) {
    throw new Error(
      `Your current plan does not include access to "${feature.replace(/_/g, " ")}". Upgrade to Weblyfy Pro to unlock this feature.`
    );
  }
  return ent;
}
