-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 13: CUSTOMER ENGAGEMENT & RETENTION SYSTEM
-- Migration: 20261227000013_customer_engagement_retention.sql
-- ============================================================================

-- 1. Customer CRM & Consents
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 1),
  email TEXT,
  phone TEXT,
  birthday DATE,
  preferred_language TEXT NOT NULL DEFAULT 'en',
  marketing_consent BOOLEAN NOT NULL DEFAULT false,
  consent_updated_at TIMESTAMPTZ,
  preferred_outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE SET NULL,
  notes TEXT,
  first_visit_at TIMESTAMPTZ DEFAULT NOW(),
  last_visit_at TIMESTAMPTZ DEFAULT NOW(),
  total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
  total_spend NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (total_spend >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_customers_org_email
  ON public.customers(organisation_id, lower(email))
  WHERE email IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_customers_org_phone
  ON public.customers(organisation_id, phone)
  WHERE phone IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_customers_org_last_visit
  ON public.customers(organisation_id, last_visit_at DESC);

CREATE TRIGGER set_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.customer_outlet_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  first_visit_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_visit_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_orders INTEGER NOT NULL DEFAULT 0,
  total_spend NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  CONSTRAINT uq_customer_outlet_activity UNIQUE (customer_id, outlet_id)
);

CREATE TABLE IF NOT EXISTS public.customer_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'sms')),
  consent_status TEXT NOT NULL CHECK (consent_status IN ('opted_in', 'opted_out')),
  consent_source TEXT NOT NULL DEFAULT 'portal',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_customer_consent_channel UNIQUE (customer_id, channel)
);

CREATE TABLE IF NOT EXISTS public.customer_segments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  description TEXT,
  rule_definition JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_default BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Loyalty Programs, Tiers, Accounts, Ledger & Rewards
CREATE TABLE IF NOT EXISTS public.loyalty_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Weblyfy Rewards',
  points_per_100 NUMERIC(8,2) NOT NULL DEFAULT 5.00 CHECK (points_per_100 >= 0),
  min_eligible_order_amount NUMERIC(10,2) NOT NULL DEFAULT 100.00 CHECK (min_eligible_order_amount >= 0),
  point_value_currency NUMERIC(8,2) NOT NULL DEFAULT 1.00 CHECK (point_value_currency > 0),
  min_redemption_points INTEGER NOT NULL DEFAULT 50 CHECK (min_redemption_points >= 1),
  max_redemption_percentage NUMERIC(5,2) NOT NULL DEFAULT 50.00 CHECK (max_redemption_percentage BETWEEN 1 AND 100),
  expiry_days INTEGER CHECK (expiry_days IS NULL OR expiry_days > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.loyalty_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  threshold_spend NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (threshold_spend >= 0),
  multiplier NUMERIC(4,2) NOT NULL DEFAULT 1.00 CHECK (multiplier >= 1.00),
  benefits TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.loyalty_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  program_id UUID NOT NULL REFERENCES public.loyalty_programs(id) ON DELETE CASCADE,
  points_balance INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
  lifetime_points INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_points >= 0),
  tier_id UUID REFERENCES public.loyalty_tiers(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_customer_loyalty_program UNIQUE (customer_id, program_id)
);

CREATE TABLE IF NOT EXISTS public.loyalty_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loyalty_account_id UUID NOT NULL REFERENCES public.loyalty_accounts(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earn', 'redeem', 'bonus', 'reversal', 'expiry', 'adjustment')),
  points INTEGER NOT NULL,
  source_type TEXT NOT NULL,
  source_id TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_tx_account ON public.loyalty_transactions(loyalty_account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  description TEXT,
  points_cost INTEGER NOT NULL CHECK (points_cost > 0),
  reward_type TEXT NOT NULL CHECK (reward_type IN ('free_item', 'flat_discount', 'percentage_discount', 'custom')),
  reward_value NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  usage_limit INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reward_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  reward_id UUID NOT NULL REFERENCES public.rewards(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  redemption_code_hash TEXT NOT NULL UNIQUE,
  redemption_code_hint TEXT NOT NULL,
  points_spent INTEGER NOT NULL CHECK (points_spent > 0),
  outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'used', 'cancelled', 'expired')),
  idempotency_key TEXT NOT NULL UNIQUE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  used_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.customer_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  discount_rule_id UUID NOT NULL REFERENCES public.discount_rules(id) ON DELETE CASCADE,
  coupon_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'expired')),
  expires_at TIMESTAMPTZ,
  redeemed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Customer Feedback & Engagement Games
CREATE TABLE IF NOT EXISTS public.customer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  public_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  rating SMALLINT CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
  food_rating SMALLINT CHECK (food_rating IS NULL OR (food_rating BETWEEN 1 AND 5)),
  service_rating SMALLINT CHECK (service_rating IS NULL OR (service_rating BETWEEN 1 AND 5)),
  ambience_rating SMALLINT CHECK (ambience_rating IS NULL OR (ambience_rating BETWEEN 1 AND 5)),
  value_rating SMALLINT CHECK (value_rating IS NULL OR (value_rating BETWEEN 1 AND 5)),
  written_review TEXT,
  private_comment TEXT,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'published', 'hidden')),
  internal_note TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.feedback_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL UNIQUE REFERENCES public.organisations(id) ON DELETE CASCADE,
  allow_anonymous BOOLEAN NOT NULL DEFAULT true,
  auto_publish_min_rating SMALLINT NOT NULL DEFAULT 4 CHECK (auto_publish_min_rating BETWEEN 1 AND 5),
  require_verified_order BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.engagement_games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  game_type TEXT NOT NULL CHECK (game_type IN ('spin_wheel', 'scratch_card', 'daily_checkin')),
  reward_pool JSONB NOT NULL DEFAULT '[]'::jsonb,
  daily_attempt_limit INTEGER NOT NULL DEFAULT 1 CHECK (daily_attempt_limit >= 1),
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.engagement_game_plays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID NOT NULL REFERENCES public.engagement_games(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  reward_label TEXT NOT NULL,
  points_awarded INTEGER NOT NULL DEFAULT 0,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Marketing Campaigns, WhatsApp & Automations
CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  campaign_type TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'in_app')),
  segment_id UUID REFERENCES public.customer_segments(id) ON DELETE SET NULL,
  subject TEXT,
  content TEXT NOT NULL,
  discount_rule_id UUID REFERENCES public.discount_rules(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sent', 'paused', 'cancelled')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.campaign_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.marketing_campaigns(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'queued' CHECK (delivery_status IN ('queued', 'sent', 'delivered', 'failed', 'skipped_no_consent')),
  provider_message_id TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.whatsapp_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL UNIQUE REFERENCES public.organisations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'meta_cloud_api',
  phone_number_id TEXT,
  business_account_id TEXT,
  is_configured BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.customer_automations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('welcome', 'birthday', 'win_back', 'feedback', 'loyalty_credit')),
  channel TEXT NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'whatsapp', 'in_app')),
  delay_hours INTEGER NOT NULL DEFAULT 0 CHECK (delay_hours >= 0),
  action_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'paused' CHECK (status IN ('active', 'paused')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.automation_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  automation_id UUID NOT NULL REFERENCES public.customer_automations(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  source_event_id TEXT NOT NULL,
  execution_status TEXT NOT NULL DEFAULT 'completed',
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_automation_idempotent UNIQUE (automation_id, customer_id, source_event_id)
);

-- 5. Strict RLS Policies
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_outlet_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.engagement_game_plays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_executions ENABLE ROW LEVEL SECURITY;

-- Org manager/owner access for CRM, Loyalty, Feedback, Marketing
CREATE POLICY "customers_org_managers" ON public.customers FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR profile_id = auth.uid()
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR profile_id = auth.uid()
  );

CREATE POLICY "customer_outlet_activity_org" ON public.customer_outlet_activity FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND (c.profile_id = auth.uid() OR public.has_org_role(c.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])))
  );

CREATE POLICY "customer_consents_rw" ON public.customer_consents FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND (c.profile_id = auth.uid() OR public.has_org_role(c.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND (c.profile_id = auth.uid() OR public.has_org_role(c.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])))
  );

CREATE POLICY "customer_segments_org" ON public.customer_segments FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "loyalty_programs_select" ON public.loyalty_programs FOR SELECT TO authenticated USING (true);
CREATE POLICY "loyalty_programs_mutate" ON public.loyalty_programs FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "loyalty_tiers_select" ON public.loyalty_tiers FOR SELECT TO authenticated USING (true);
CREATE POLICY "loyalty_tiers_mutate" ON public.loyalty_tiers FOR ALL TO authenticated
  USING (public.is_platform_admin() OR EXISTS (SELECT 1 FROM public.loyalty_programs lp WHERE lp.id = program_id AND public.has_org_role(lp.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])))
  WITH CHECK (public.is_platform_admin() OR EXISTS (SELECT 1 FROM public.loyalty_programs lp WHERE lp.id = program_id AND public.has_org_role(lp.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])));

CREATE POLICY "loyalty_accounts_rw" ON public.loyalty_accounts FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND (c.profile_id = auth.uid() OR public.has_org_role(c.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])))
  );

CREATE POLICY "loyalty_transactions_select" ON public.loyalty_transactions FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.loyalty_accounts la
      INNER JOIN public.customers c ON c.id = la.customer_id
      WHERE la.id = loyalty_account_id AND (c.profile_id = auth.uid() OR public.has_org_role(c.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
    )
  );

CREATE POLICY "rewards_select" ON public.rewards FOR SELECT TO authenticated USING (true);
CREATE POLICY "rewards_mutate" ON public.rewards FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "reward_redemptions_select" ON public.reward_redemptions FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "customer_coupons_select" ON public.customer_coupons FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND c.profile_id = auth.uid())
  );

CREATE POLICY "customer_feedback_org" ON public.customer_feedback FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "feedback_settings_org" ON public.feedback_settings FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "engagement_games_select" ON public.engagement_games FOR SELECT TO authenticated USING (true);
CREATE POLICY "engagement_games_mutate" ON public.engagement_games FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "engagement_game_plays_select" ON public.engagement_game_plays FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.customers c WHERE c.id = customer_id AND (c.profile_id = auth.uid() OR public.has_org_role(c.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])))
  );

CREATE POLICY "marketing_campaigns_org" ON public.marketing_campaigns FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "campaign_deliveries_org" ON public.campaign_deliveries FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR EXISTS (SELECT 1 FROM public.marketing_campaigns mc WHERE mc.id = campaign_id AND public.has_org_role(mc.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])));

CREATE POLICY "whatsapp_config_org" ON public.whatsapp_config FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "customer_automations_org" ON public.customer_automations FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "automation_executions_org" ON public.automation_executions FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR EXISTS (SELECT 1 FROM public.customer_automations ca WHERE ca.id = automation_id AND public.has_org_role(ca.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])));

-- 6. Atomic Loyalty Redemption RPC (prevents double-spend & replay)
CREATE OR REPLACE FUNCTION public.redeem_loyalty_reward(
  p_customer_id UUID,
  p_reward_id UUID,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_customer RECORD;
  v_reward RECORD;
  v_account RECORD;
  v_existing RECORD;
  v_raw_code TEXT;
  v_code_hash TEXT;
  v_redemption_id UUID;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_existing FROM public.reward_redemptions WHERE idempotency_key = trim(p_idempotency_key) LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('redemption_id', v_existing.id, 'code_hint', v_existing.redemption_code_hint, 'duplicate', true);
  END IF;

  SELECT * INTO v_customer FROM public.customers WHERE id = p_customer_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer not found'; END IF;

  IF NOT (v_customer.profile_id = v_actor OR public.is_platform_admin() OR public.has_org_role(v_customer.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])) THEN
    RAISE EXCEPTION 'Unauthorized reward redemption';
  END IF;

  SELECT * INTO v_reward FROM public.rewards WHERE id = p_reward_id AND organisation_id = v_customer.organisation_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Reward is unavailable'; END IF;

  SELECT * INTO v_account
  FROM public.loyalty_accounts
  WHERE customer_id = v_customer.id
  FOR UPDATE;

  IF NOT FOUND OR v_account.points_balance < v_reward.points_cost THEN
    RAISE EXCEPTION 'Insufficient loyalty points';
  END IF;

  v_raw_code := 'RWD-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 8));
  v_code_hash := encode(digest(v_raw_code, 'sha256'), 'hex');

  UPDATE public.loyalty_accounts
  SET points_balance = points_balance - v_reward.points_cost, updated_at = NOW()
  WHERE id = v_account.id;

  INSERT INTO public.loyalty_transactions (
    loyalty_account_id, transaction_type, points, source_type, source_id, idempotency_key, description
  )
  VALUES (
    v_account.id, 'redeem', -v_reward.points_cost, 'reward', v_reward.id::text, 'tx-' || trim(p_idempotency_key), 'Redeemed ' || v_reward.name
  );

  INSERT INTO public.reward_redemptions (
    organisation_id, reward_id, customer_id, redemption_code_hash, redemption_code_hint, points_spent, outlet_id, idempotency_key
  )
  VALUES (
    v_customer.organisation_id, v_reward.id, v_customer.id, v_code_hash, v_raw_code, v_reward.points_cost, v_reward.outlet_id, trim(p_idempotency_key)
  )
  RETURNING id INTO v_redemption_id;

  RETURN jsonb_build_object(
    'redemption_id', v_redemption_id,
    'redemption_code', v_raw_code,
    'points_spent', v_reward.points_cost,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_loyalty_reward(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_loyalty_reward(UUID, UUID, TEXT) TO authenticated;

-- 7. Public Feedback Lookup & Submission RPC
CREATE OR REPLACE FUNCTION public.submit_public_feedback(
  p_token TEXT,
  p_rating SMALLINT,
  p_food_rating SMALLINT DEFAULT NULL,
  p_service_rating SMALLINT DEFAULT NULL,
  p_ambience_rating SMALLINT DEFAULT NULL,
  p_value_rating SMALLINT DEFAULT NULL,
  p_written_review TEXT DEFAULT NULL,
  p_private_comment TEXT DEFAULT NULL,
  p_is_anonymous BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fb RECORD;
  v_settings RECORD;
  v_mod_status TEXT := 'pending';
BEGIN
  SELECT * INTO v_fb FROM public.customer_feedback WHERE public_token = p_token FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid feedback link'; END IF;
  IF v_fb.submitted_at IS NOT NULL THEN RAISE EXCEPTION 'Feedback has already been submitted for this link'; END IF;

  SELECT * INTO v_settings FROM public.feedback_settings WHERE organisation_id = v_fb.organisation_id;
  IF FOUND AND p_rating >= v_settings.auto_publish_min_rating THEN
    v_mod_status := 'published';
  END IF;

  UPDATE public.customer_feedback
  SET
    rating = p_rating,
    food_rating = p_food_rating,
    service_rating = p_service_rating,
    ambience_rating = p_ambience_rating,
    value_rating = p_value_rating,
    written_review = NULLIF(trim(COALESCE(p_written_review, '')), ''),
    private_comment = NULLIF(trim(COALESCE(p_private_comment, '')), ''),
    is_anonymous = p_is_anonymous,
    moderation_status = v_mod_status,
    submitted_at = NOW()
  WHERE id = v_fb.id;

  RETURN jsonb_build_object('submitted', true, 'moderation_status', v_mod_status);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_public_feedback(TEXT, SMALLINT, SMALLINT, SMALLINT, SMALLINT, SMALLINT, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_feedback(TEXT, SMALLINT, SMALLINT, SMALLINT, SMALLINT, SMALLINT, TEXT, TEXT, BOOLEAN) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_public_feedback_context(p_token TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'public_token', cf.public_token,
    'already_submitted', (cf.submitted_at IS NOT NULL),
    'outlet_name', ro.name,
    'organisation_name', o.name,
    'allow_anonymous', COALESCE(fs.allow_anonymous, true)
  )
  FROM public.customer_feedback cf
  INNER JOIN public.restaurant_outlets ro ON ro.id = cf.outlet_id
  INNER JOIN public.organisations o ON o.id = cf.organisation_id
  LEFT JOIN public.feedback_settings fs ON fs.organisation_id = cf.organisation_id
  WHERE cf.public_token = p_token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_feedback_context(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_feedback_context(TEXT) TO anon, authenticated;
