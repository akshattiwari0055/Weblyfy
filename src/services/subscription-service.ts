import type {
  OrganisationSubscriptionRecord,
  PlatformBillingSettingsRecord,
  SubscriptionCouponRecord,
  SubscriptionInvoiceRecord,
  SubscriptionPaymentRecord,
  SubscriptionPlanRecord,
} from "@/constants/subscriptions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getActivePublicPlans(): Promise<
  SubscriptionPlanRecord[]
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("subscription_plans")
    .select("*")
    .eq("status", "active")
    .order("display_order", { ascending: true });

  return ((data as SubscriptionPlanRecord[] | null) ?? []).map((p) => ({
    ...p,
    monthly_price: Number(p.monthly_price),
    annual_price: Number(p.annual_price),
  }));
}

export async function getOwnerSubscriptionData(organisationId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      plans: [] as SubscriptionPlanRecord[],
      activeSub: null as OrganisationSubscriptionRecord | null,
      history: [] as OrganisationSubscriptionRecord[],
      invoices: [] as SubscriptionInvoiceRecord[],
      payments: [] as SubscriptionPaymentRecord[],
      trialUsed: false,
      outletCount: 0,
      staffCount: 0,
    };
  }

  const [plans, subsRes, invRes, payRes, outletsRes, staffRes] =
    await Promise.all([
      getActivePublicPlans(),
      supabase
        .from("organisation_subscriptions")
        .select(
          "*, plan:subscription_plans!organisation_subscriptions_plan_id_fkey(name, monthly_price, annual_price), pending_plan:subscription_plans!organisation_subscriptions_pending_plan_id_fkey(name)"
        )
        .eq("organisation_id", organisationId)
        .order("created_at", { ascending: false }),
      supabase
        .from("subscription_invoices")
        .select("*")
        .eq("organisation_id", organisationId)
        .order("issued_at", { ascending: false }),
      supabase
        .from("subscription_payments")
        .select("*")
        .eq("organisation_id", organisationId)
        .order("created_at", { ascending: false }),
      supabase
        .from("restaurant_outlets")
        .select("id", { count: "exact", head: true })
        .eq("organisation_id", organisationId),
      supabase
        .from("memberships")
        .select("id", { count: "exact", head: true })
        .eq("organisation_id", organisationId)
        .eq("status", "active"),
    ]);

  const rawSubs =
    (subsRes.data as unknown as Array<
      OrganisationSubscriptionRecord & {
        plan: { name: string; monthly_price: number; annual_price: number } | null;
        pending_plan: { name: string } | null;
      }
    > | null) ?? [];

  const history: OrganisationSubscriptionRecord[] = rawSubs.map((s) => ({
    ...s,
    plan_name: s.plan?.name ?? "Plan",
    pending_plan_name: s.pending_plan?.name ?? null,
    monthly_price: s.plan ? Number(s.plan.monthly_price) : 0,
    annual_price: s.plan ? Number(s.plan.annual_price) : 0,
  }));

  const activeSub =
    history.find((s) =>
      ["trialing", "active", "past_due", "pending"].includes(
        s.subscription_status
      )
    ) ??
    history[0] ??
    null;

  const trialUsed = history.some((s) => Boolean(s.trial_start));

  return {
    plans,
    activeSub,
    history,
    invoices: (
      (invRes.data as SubscriptionInvoiceRecord[] | null) ?? []
    ).map((i) => ({
      ...i,
      subtotal: Number(i.subtotal),
      discount_amount: Number(i.discount_amount),
      tax_amount: Number(i.tax_amount),
      total_amount: Number(i.total_amount),
    })),
    payments: (
      (payRes.data as SubscriptionPaymentRecord[] | null) ?? []
    ).map((p) => ({
      ...p,
      amount: Number(p.amount),
    })),
    trialUsed,
    outletCount: outletsRes.count ?? 0,
    staffCount: staffRes.count ?? 0,
  };
}

export async function getAdminSaaSBillingData() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      plans: [] as SubscriptionPlanRecord[],
      subscriptions: [] as OrganisationSubscriptionRecord[],
      invoices: [] as SubscriptionInvoiceRecord[],
      payments: [] as SubscriptionPaymentRecord[],
      coupons: [] as SubscriptionCouponRecord[],
      settings: null as PlatformBillingSettingsRecord | null,
    };
  }

  const [plansRes, subsRes, invRes, payRes, coupRes, setRes] =
    await Promise.all([
      supabase
        .from("subscription_plans")
        .select("*")
        .order("display_order", { ascending: true }),
      supabase
        .from("organisation_subscriptions")
        .select(
          "*, org:organisations(name), plan:subscription_plans!organisation_subscriptions_plan_id_fkey(name, monthly_price, annual_price)"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("subscription_invoices")
        .select("*, org:organisations(name)")
        .order("issued_at", { ascending: false })
        .limit(100),
      supabase
        .from("subscription_payments")
        .select("*, org:organisations(name)")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("subscription_coupons")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("platform_billing_settings").select("*").limit(1).maybeSingle(),
    ]);

  const rawSubs =
    (subsRes.data as unknown as Array<
      OrganisationSubscriptionRecord & {
        org: { name: string } | null;
        plan: { name: string; monthly_price: number; annual_price: number } | null;
      }
    > | null) ?? [];

  return {
    plans: ((plansRes.data as SubscriptionPlanRecord[] | null) ?? []).map(
      (p) => ({
        ...p,
        monthly_price: Number(p.monthly_price),
        annual_price: Number(p.annual_price),
      })
    ),
    subscriptions: rawSubs.map((s) => ({
      ...s,
      organisation_name: s.org?.name ?? "Organisation",
      plan_name: s.plan?.name ?? "Plan",
      monthly_price: s.plan ? Number(s.plan.monthly_price) : 0,
      annual_price: s.plan ? Number(s.plan.annual_price) : 0,
    })),
    invoices: (
      (invRes.data as unknown as Array<
        SubscriptionInvoiceRecord & { org: { name: string } | null }
      > | null) ?? []
    ).map((i) => ({
      ...i,
      organisation_name: i.org?.name ?? "Organisation",
      subtotal: Number(i.subtotal),
      discount_amount: Number(i.discount_amount),
      tax_amount: Number(i.tax_amount),
      total_amount: Number(i.total_amount),
    })),
    payments: (
      (payRes.data as unknown as Array<
        SubscriptionPaymentRecord & { org: { name: string } | null }
      > | null) ?? []
    ).map((p) => ({
      ...p,
      organisation_name: p.org?.name ?? "Organisation",
      amount: Number(p.amount),
    })),
    coupons: (coupRes.data as SubscriptionCouponRecord[] | null) ?? [],
    settings:
      (setRes.data as PlatformBillingSettingsRecord | null) ?? null,
  };
}
