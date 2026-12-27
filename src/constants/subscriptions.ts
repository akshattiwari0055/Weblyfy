export type SubscriptionStatus =
  | "pending"
  | "trialing"
  | "active"
  | "past_due"
  | "suspended"
  | "cancelled"
  | "expired";

export interface SubscriptionPlanRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  monthly_price: number;
  annual_price: number;
  currency: string;
  billing_interval_options: string[];
  trial_days: number;
  feature_entitlements: Record<string, boolean>;
  usage_limits: {
    max_outlets?: number;
    max_staff?: number;
    max_monthly_orders?: number | null;
  };
  is_featured: boolean;
  status: "active" | "inactive" | "archived";
  display_order: number;
}

export interface OrganisationSubscriptionRecord {
  id: string;
  organisation_id: string;
  organisation_name?: string;
  plan_id: string;
  plan_name?: string;
  pending_plan_id: string | null;
  pending_plan_name?: string | null;
  provider: "manual" | "razorpay";
  billing_interval: "monthly" | "annual";
  subscription_status: SubscriptionStatus;
  current_period_start: string | null;
  current_period_end: string | null;
  trial_start: string | null;
  trial_end: string | null;
  cancel_at_period_end: boolean;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  monthly_price?: number;
  annual_price?: number;
  created_at: string;
}

export interface SubscriptionInvoiceRecord {
  id: string;
  organisation_id: string;
  organisation_name?: string;
  subscription_id: string;
  invoice_number: string;
  plan_name_snapshot: string;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  invoice_status: "draft" | "open" | "paid" | "void" | "uncollectible";
  billing_period_start: string | null;
  billing_period_end: string | null;
  issued_at: string;
  paid_at: string | null;
}

export interface SubscriptionPaymentRecord {
  id: string;
  organisation_id: string;
  organisation_name?: string;
  subscription_id: string;
  invoice_id: string;
  provider: string;
  provider_payment_id: string | null;
  amount: number;
  currency: string;
  payment_status: "pending" | "completed" | "failed" | "refunded";
  payment_method: string | null;
  failure_reason: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface SubscriptionCouponRecord {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  usage_limit: number | null;
  usage_count: number;
  status: "active" | "inactive";
}

export interface PlatformBillingSettingsRecord {
  id: string;
  legal_entity_name: string;
  gstin: string | null;
  billing_address: string | null;
  billing_state: string | null;
  invoice_prefix: string;
  invoice_sequence: number;
  tax_percentage: number;
  retry_schedule_days: number[];
  grace_period_days: number;
}
