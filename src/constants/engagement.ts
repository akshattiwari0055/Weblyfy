export interface CustomerRecord {
  id: string;
  organisation_id: string;
  profile_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  birthday: string | null;
  preferred_language: string;
  marketing_consent: boolean;
  preferred_outlet_id: string | null;
  notes: string | null;
  first_visit_at: string | null;
  last_visit_at: string | null;
  total_orders: number;
  total_spend: number;
  loyalty_points?: number;
  tier_name?: string | null;
}

export interface CustomerSegmentRecord {
  id: string;
  name: string;
  description: string | null;
  rule_definition: {
    min_orders?: number;
    min_spend?: number;
    inactive_days?: number;
    marketing_consent_only?: boolean;
  };
  is_default: boolean;
  status: "active" | "inactive";
}

export interface LoyaltyProgramRecord {
  id: string;
  name: string;
  points_per_100: number;
  min_eligible_order_amount: number;
  point_value_currency: number;
  min_redemption_points: number;
  max_redemption_percentage: number;
  expiry_days: number | null;
  status: "active" | "inactive";
}

export interface LoyaltyTierRecord {
  id: string;
  program_id: string;
  name: string;
  threshold_spend: number;
  multiplier: number;
  benefits: string | null;
  sort_order: number;
}

export interface LoyaltyTransactionRecord {
  id: string;
  loyalty_account_id: string;
  customer_name?: string;
  transaction_type:
    | "earn"
    | "redeem"
    | "bonus"
    | "reversal"
    | "expiry"
    | "adjustment";
  points: number;
  source_type: string;
  description: string | null;
  created_at: string;
}

export interface RewardRecord {
  id: string;
  outlet_id: string | null;
  name: string;
  description: string | null;
  points_cost: number;
  reward_type: "free_item" | "flat_discount" | "percentage_discount" | "custom";
  reward_value: number;
  status: "active" | "inactive";
}

export interface CustomerFeedbackRecord {
  id: string;
  outlet_id: string;
  outlet_name?: string;
  customer_id: string | null;
  customer_name?: string | null;
  public_token: string;
  rating: number | null;
  food_rating: number | null;
  service_rating: number | null;
  ambience_rating: number | null;
  value_rating: number | null;
  written_review: string | null;
  private_comment: string | null;
  is_anonymous: boolean;
  moderation_status: "pending" | "published" | "hidden";
  internal_note: string | null;
  submitted_at: string | null;
  created_at: string;
}

export interface MarketingCampaignRecord {
  id: string;
  name: string;
  campaign_type: string;
  channel: "email" | "whatsapp" | "in_app";
  segment_id: string | null;
  subject: string | null;
  content: string;
  scheduled_at: string | null;
  status: "draft" | "scheduled" | "sent" | "paused" | "cancelled";
  created_at: string;
}

export interface CustomerAutomationRecord {
  id: string;
  name: string;
  trigger_type: "welcome" | "birthday" | "win_back" | "feedback" | "loyalty_credit";
  channel: "email" | "whatsapp" | "in_app";
  delay_hours: number;
  status: "active" | "paused";
}

export interface WhatsAppConfigRecord {
  id: string;
  phone_number_id: string | null;
  business_account_id: string | null;
  is_configured: boolean;
}

export const DEFAULT_SEGMENT_PRESETS = [
  {
    name: "New Customers",
    description: "First-time diners with 1 completed order",
    rule_definition: { min_orders: 1 },
  },
  {
    name: "Returning Customers",
    description: "Customers with 2 or more completed orders",
    rule_definition: { min_orders: 2 },
  },
  {
    name: "High-Value Customers",
    description: "Customers with ₹5,000+ lifetime spend",
    rule_definition: { min_spend: 5000 },
  },
  {
    name: "At-Risk / Inactive",
    description: "Have not visited in the last 30 days",
    rule_definition: { inactive_days: 30 },
  },
];
