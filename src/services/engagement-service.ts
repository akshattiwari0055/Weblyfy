import type {
  CustomerAutomationRecord,
  CustomerFeedbackRecord,
  CustomerRecord,
  CustomerSegmentRecord,
  LoyaltyProgramRecord,
  LoyaltyTierRecord,
  LoyaltyTransactionRecord,
  MarketingCampaignRecord,
  RewardRecord,
  WhatsAppConfigRecord,
} from "@/constants/engagement";
import { MANAGEMENT_ROLES } from "@/constants/roles";
import { requireAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireEngagementManagerContext() {
  const ctx = await requireAuthContext();
  const isManager =
    ctx.isPlatformAdmin ||
    Boolean(
      ctx.activeMembership &&
        MANAGEMENT_ROLES.includes(ctx.activeMembership.role)
    );
  return { ctx, isManager };
}

export async function getOrganisationEngagementData(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      customers: [] as CustomerRecord[],
      segments: [] as CustomerSegmentRecord[],
      program: null as LoyaltyProgramRecord | null,
      tiers: [] as LoyaltyTierRecord[],
      rewards: [] as RewardRecord[],
      transactions: [] as LoyaltyTransactionRecord[],
      feedback: [] as CustomerFeedbackRecord[],
      feedbackSettings: null as {
        allow_anonymous: boolean;
        auto_publish_min_rating: number;
      } | null,
      campaigns: [] as MarketingCampaignRecord[],
      automations: [] as CustomerAutomationRecord[],
      whatsappConfig: null as WhatsAppConfigRecord | null,
      coupons: [] as Array<{
        id: string;
        coupon_code: string;
        status: string;
        customer_name: string;
        created_at: string;
      }>,
    };
  }

  const [
    custRes,
    segRes,
    progRes,
    rewardsRes,
    fbRes,
    fbSetRes,
    campRes,
    autoRes,
    waRes,
    outletsRes,
    couponsRes,
  ] = await Promise.all([
    supabase
      .from("customers")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("last_visit_at", { ascending: false })
      .limit(200),
    supabase
      .from("customer_segments")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("loyalty_programs")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("rewards")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("points_cost", { ascending: true }),
    supabase
      .from("customer_feedback")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("feedback_settings")
      .select("*")
      .eq("organisation_id", organisationId)
      .maybeSingle(),
    supabase
      .from("marketing_campaigns")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("customer_automations")
      .select("*")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("whatsapp_config")
      .select("id, phone_number_id, business_account_id, is_configured")
      .eq("organisation_id", organisationId)
      .maybeSingle(),
    supabase
      .from("restaurant_outlets")
      .select("id, name")
      .eq("organisation_id", organisationId),
    supabase
      .from("customer_coupons")
      .select("id, coupon_code, status, customer_id, created_at")
      .eq("organisation_id", organisationId)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const outletMap = new Map<string, string>();
  for (const o of (outletsRes.data as Array<{ id: string; name: string }> | null) ?? []) {
    outletMap.set(o.id, o.name);
  }

  const customers = ((custRes.data as CustomerRecord[] | null) ?? []).map((c) => ({
    ...c,
    total_spend: Number(c.total_spend),
  }));
  const custMap = new Map(customers.map((c) => [c.id, c.full_name]));

  const program = (progRes.data as LoyaltyProgramRecord | null) ?? null;
  let tiers: LoyaltyTierRecord[] = [];
  let transactions: LoyaltyTransactionRecord[] = [];

  if (program) {
    const [tiersRes, accRes] = await Promise.all([
      supabase
        .from("loyalty_tiers")
        .select("*")
        .eq("program_id", program.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("loyalty_accounts")
        .select("id, customer_id, points_balance, tier_id")
        .eq("program_id", program.id),
    ]);
    tiers = (tiersRes.data as LoyaltyTierRecord[] | null) ?? [];
    const tierMap = new Map(tiers.map((t) => [t.id, t.name]));
    const accRows =
      (accRes.data as Array<{
        id: string;
        customer_id: string;
        points_balance: number;
        tier_id: string | null;
      }> | null) ?? [];

    const accByCust = new Map(accRows.map((a) => [a.customer_id, a]));
    for (const c of customers) {
      const acc = accByCust.get(c.id);
      c.loyalty_points = acc?.points_balance ?? 0;
      c.tier_name = acc?.tier_id ? tierMap.get(acc.tier_id) ?? null : null;
    }

    if (accRows.length > 0) {
      const txRes = await supabase
        .from("loyalty_transactions")
        .select("*")
        .in(
          "loyalty_account_id",
          accRows.map((a) => a.id)
        )
        .order("created_at", { ascending: false })
        .limit(100);
      const custByAcc = new Map(
        accRows.map((a) => [a.id, custMap.get(a.customer_id) ?? "Customer"])
      );
      transactions = (
        (txRes.data as LoyaltyTransactionRecord[] | null) ?? []
      ).map((t) => ({
        ...t,
        customer_name: custByAcc.get(t.loyalty_account_id) ?? "Customer",
      }));
    }
  }

  const feedback = ((fbRes.data as CustomerFeedbackRecord[] | null) ?? []).map(
    (f) => ({
      ...f,
      outlet_name: outletMap.get(f.outlet_id) ?? "Outlet",
      customer_name: f.is_anonymous
        ? "Anonymous"
        : f.customer_id
          ? custMap.get(f.customer_id) ?? "Guest"
          : "Guest",
    })
  );

  const coupons = (
    (couponsRes.data as Array<{
      id: string;
      coupon_code: string;
      status: string;
      customer_id: string;
      created_at: string;
    }> | null) ?? []
  ).map((c) => ({
    ...c,
    customer_name: custMap.get(c.customer_id) ?? "Customer",
  }));

  return {
    customers,
    segments: (segRes.data as CustomerSegmentRecord[] | null) ?? [],
    program,
    tiers,
    rewards: (rewardsRes.data as RewardRecord[] | null) ?? [],
    transactions,
    feedback,
    feedbackSettings:
      (fbSetRes.data as {
        allow_anonymous: boolean;
        auto_publish_min_rating: number;
      } | null) ?? null,
    campaigns: (campRes.data as MarketingCampaignRecord[] | null) ?? [],
    automations: (autoRes.data as CustomerAutomationRecord[] | null) ?? [],
    whatsappConfig: (waRes.data as WhatsAppConfigRecord | null) ?? null,
    coupons,
  };
}

export async function getCustomerPortalData(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [custRes, ordersRes] = await Promise.all([
    supabase
      .from("customers")
      .select("*")
      .eq("profile_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("orders")
      .select(
        "id, order_number, status, total_amount, currency, created_at, outlet:restaurant_outlets(name)"
      )
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const customer = (custRes.data as CustomerRecord | null) ?? null;
  if (!customer) {
    return {
      customer: null,
      pointsBalance: 0,
      tierName: null as string | null,
      rewards: [] as RewardRecord[],
      transactions: [] as LoyaltyTransactionRecord[],
      redemptions: [] as Array<{
        id: string;
        redemption_code_hint: string;
        points_spent: number;
        status: string;
        redeemed_at: string;
      }>,
      coupons: [] as Array<{ id: string; coupon_code: string; status: string }>,
      orders:
        (ordersRes.data as unknown as Array<{
          id: string;
          order_number: string;
          status: string;
          total_amount: number;
          currency: string;
          created_at: string;
          outlet: { name: string } | null;
        }> | null) ?? [],
    };
  }

  const [accRes, rewardsRes, redemptionsRes, couponsRes] = await Promise.all([
    supabase
      .from("loyalty_accounts")
      .select("id, points_balance, tier:loyalty_tiers(name)")
      .eq("customer_id", customer.id)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("rewards")
      .select("*")
      .eq("organisation_id", customer.organisation_id)
      .eq("status", "active"),
    supabase
      .from("reward_redemptions")
      .select("id, redemption_code_hint, points_spent, status, redeemed_at")
      .eq("customer_id", customer.id)
      .order("redeemed_at", { ascending: false }),
    supabase
      .from("customer_coupons")
      .select("id, coupon_code, status")
      .eq("customer_id", customer.id)
      .eq("status", "active"),
  ]);

  const acc = accRes.data as unknown as {
    id: string;
    points_balance: number;
    tier: { name: string } | null;
  } | null;

  let transactions: LoyaltyTransactionRecord[] = [];
  if (acc) {
    const txRes = await supabase
      .from("loyalty_transactions")
      .select("*")
      .eq("loyalty_account_id", acc.id)
      .order("created_at", { ascending: false })
      .limit(30);
    transactions = (txRes.data as LoyaltyTransactionRecord[] | null) ?? [];
  }

  return {
    customer,
    pointsBalance: acc?.points_balance ?? 0,
    tierName: acc?.tier?.name ?? "Bronze",
    rewards: (rewardsRes.data as RewardRecord[] | null) ?? [],
    transactions,
    redemptions:
      (redemptionsRes.data as Array<{
        id: string;
        redemption_code_hint: string;
        points_spent: number;
        status: string;
        redeemed_at: string;
      }> | null) ?? [],
    coupons:
      (couponsRes.data as Array<{
        id: string;
        coupon_code: string;
        status: string;
      }> | null) ?? [],
    orders:
      (ordersRes.data as unknown as Array<{
        id: string;
        order_number: string;
        status: string;
        total_amount: number;
        currency: string;
        created_at: string;
        outlet: { name: string } | null;
      }> | null) ?? [],
  };
}
