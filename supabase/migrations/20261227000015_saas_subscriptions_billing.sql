-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 14: SAAS SUBSCRIPTION & BILLING MANAGEMENT
-- Migration: 20261227000015_saas_subscriptions_billing.sql
-- ============================================================================

-- 1. Platform Billing Settings (Weblyfy legal entity & dunning config)
CREATE TABLE IF NOT EXISTS public.platform_billing_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_entity_name TEXT NOT NULL DEFAULT 'Weblyfy Technologies Pvt. Ltd.',
  gstin TEXT,
  billing_address TEXT DEFAULT 'Bengaluru, Karnataka, India',
  billing_state TEXT DEFAULT 'Karnataka',
  invoice_prefix TEXT NOT NULL DEFAULT 'WBL-SUB',
  invoice_sequence INTEGER NOT NULL DEFAULT 1000,
  tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 18.00 CHECK (tax_percentage >= 0),
  retry_schedule_days INTEGER[] NOT NULL DEFAULT '{1,3,5}',
  grace_period_days INTEGER NOT NULL DEFAULT 7 CHECK (grace_period_days >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_billing_settings (legal_entity_name)
SELECT 'Weblyfy Technologies Pvt. Ltd.'
WHERE NOT EXISTS (SELECT 1 FROM public.platform_billing_settings);

-- 2. Subscription Plans
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  monthly_price NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (monthly_price >= 0),
  annual_price NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (annual_price >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  billing_interval_options TEXT[] NOT NULL DEFAULT '{monthly,annual}',
  trial_days INTEGER NOT NULL DEFAULT 14 CHECK (trial_days >= 0),
  feature_entitlements JSONB NOT NULL DEFAULT '{}'::jsonb,
  usage_limits JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_subscription_plans_updated_at
  BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Seed configurable starter plans (only if slug absent)
INSERT INTO public.subscription_plans (
  name, slug, description, monthly_price, annual_price, trial_days,
  feature_entitlements, usage_limits, is_featured, display_order
)
VALUES
  (
    'Starter',
    'starter',
    'Essential QR menu ordering and single-outlet operations.',
    999.00,
    9990.00,
    14,
    '{"qr_ordering":true,"kds":false,"staff_management":false,"loyalty":false,"marketing":false,"advanced_analytics":false,"multi_outlet":false}'::jsonb,
    '{"max_outlets":1,"max_staff":10}'::jsonb,
    false,
    1
  ),
  (
    'Growth',
    'growth',
    'Multi-outlet operations, live KDS, floor management, and staff scheduling.',
    1999.00,
    19990.00,
    14,
    '{"qr_ordering":true,"kds":true,"staff_management":true,"loyalty":false,"marketing":false,"advanced_analytics":true,"multi_outlet":true}'::jsonb,
    '{"max_outlets":5,"max_staff":50}'::jsonb,
    true,
    2
  ),
  (
    'Pro',
    'pro',
    'Full Restaurant OS with Loyalty, CRM, Marketing Automations & POS.',
    3999.00,
    39990.00,
    14,
    '{"qr_ordering":true,"kds":true,"staff_management":true,"loyalty":true,"marketing":true,"advanced_analytics":true,"multi_outlet":true}'::jsonb,
    '{"max_outlets":25,"max_staff":250}'::jsonb,
    false,
    3
  ),
  (
    'Enterprise',
    'enterprise',
    'Custom pricing, unlimited outlets, dedicated support, and custom integrations.',
    0.00,
    0.00,
    30,
    '{"qr_ordering":true,"kds":true,"staff_management":true,"loyalty":true,"marketing":true,"advanced_analytics":true,"multi_outlet":true,"priority_support":true}'::jsonb,
    '{"max_outlets":999,"max_staff":9999}'::jsonb,
    false,
    4
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. Organisation Subscriptions
CREATE TABLE IF NOT EXISTS public.organisation_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  pending_plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'manual' CHECK (provider IN ('manual', 'razorpay')),
  provider_customer_id TEXT,
  provider_subscription_id TEXT,
  billing_interval TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_interval IN ('monthly', 'annual')),
  subscription_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (subscription_status IN ('pending', 'trialing', 'active', 'past_due', 'suspended', 'cancelled', 'expired')),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  trial_start TIMESTAMPTZ,
  trial_end TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT false,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_org_subs_org_status
  ON public.organisation_subscriptions(organisation_id, subscription_status);

CREATE TRIGGER set_org_subscriptions_updated_at
  BEFORE UPDATE ON public.organisation_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Subscription Events Audit Log
CREATE TABLE IF NOT EXISTS public.subscription_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.organisation_subscriptions(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. SaaS Subscription Invoices & Payments (strictly separate from Part 12)
CREATE TABLE IF NOT EXISTS public.subscription_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.organisation_subscriptions(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  plan_name_snapshot TEXT NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  currency TEXT NOT NULL DEFAULT 'INR',
  invoice_status TEXT NOT NULL DEFAULT 'open'
    CHECK (invoice_status IN ('draft', 'open', 'paid', 'void', 'uncollectible')),
  billing_period_start TIMESTAMPTZ,
  billing_period_end TIMESTAMPTZ,
  billing_details_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  platform_entity_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscription_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.organisation_subscriptions(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.subscription_invoices(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'razorpay',
  provider_order_id TEXT,
  provider_payment_id TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_method TEXT,
  failure_reason TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscription_gateway_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processing_status TEXT NOT NULL DEFAULT 'processed',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SaaS Promotional Coupons
CREATE TABLE IF NOT EXISTS public.subscription_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
  usage_limit INTEGER,
  usage_count INTEGER NOT NULL DEFAULT 0,
  valid_from TIMESTAMPTZ,
  valid_until TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscription_coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.subscription_coupons(id) ON DELETE CASCADE,
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.organisation_subscriptions(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_sub_coupon_org UNIQUE (coupon_id, organisation_id)
);

-- 7. Usage & Dunning Retry Jobs
CREATE TABLE IF NOT EXISTS public.subscription_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  subscription_id UUID NOT NULL REFERENCES public.organisation_subscriptions(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  usage_value INTEGER NOT NULL DEFAULT 0,
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscription_retry_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.organisation_subscriptions(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES public.subscription_invoices(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  retry_status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (retry_status IN ('scheduled', 'processing', 'recovered', 'failed', 'cancelled')),
  attempt_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Strict RLS Policies
ALTER TABLE public.platform_billing_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisation_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_gateway_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_retry_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_billing_settings_select" ON public.platform_billing_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "platform_billing_settings_admin" ON public.platform_billing_settings FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "subscription_plans_public_read" ON public.subscription_plans FOR SELECT TO anon, authenticated
  USING (status = 'active' OR public.is_platform_admin());
CREATE POLICY "subscription_plans_admin_mutate" ON public.subscription_plans FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "org_subscriptions_select" ON public.organisation_subscriptions FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));
CREATE POLICY "org_subscriptions_admin_mutate" ON public.organisation_subscriptions FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "subscription_events_select" ON public.subscription_events FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.organisation_subscriptions os WHERE os.id = subscription_id AND public.is_org_member(os.organisation_id))
  );

CREATE POLICY "subscription_invoices_select" ON public.subscription_invoices FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "subscription_payments_select" ON public.subscription_payments FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "subscription_coupons_admin" ON public.subscription_coupons FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "subscription_usage_select" ON public.subscription_usage FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "subscription_retry_jobs_admin" ON public.subscription_retry_jobs FOR ALL TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- 9. Atomic Trial & Checkout RPCs
CREATE OR REPLACE FUNCTION public.start_organisation_trial(
  p_organisation_id UUID,
  p_plan_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_plan RECORD;
  v_sub_id UUID;
  v_trial_end TIMESTAMPTZ;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  IF NOT (public.is_platform_admin() OR public.has_org_role(
    p_organisation_id,
    ARRAY['hotel_owner','restaurant_owner']::public.organisation_role[]
  )) THEN
    RAISE EXCEPTION 'Only organisation owners can start a subscription trial';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.organisation_subscriptions
    WHERE organisation_id = p_organisation_id AND trial_start IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Your organisation has already used its free trial.';
  END IF;

  SELECT * INTO v_plan FROM public.subscription_plans WHERE id = p_plan_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Selected plan is unavailable'; END IF;

  v_trial_end := NOW() + (v_plan.trial_days || ' days')::INTERVAL;

  INSERT INTO public.organisation_subscriptions (
    organisation_id, plan_id, billing_interval, subscription_status,
    current_period_start, current_period_end, trial_start, trial_end
  )
  VALUES (
    p_organisation_id, v_plan.id, 'monthly', 'trialing',
    NOW(), v_trial_end, NOW(), v_trial_end
  )
  RETURNING id INTO v_sub_id;

  INSERT INTO public.subscription_events (subscription_id, actor_id, event_type, new_status, metadata)
  VALUES (v_sub_id, v_actor, 'trial_started', 'trialing', jsonb_build_object('plan', v_plan.name, 'trial_days', v_plan.trial_days));

  RETURN jsonb_build_object('subscription_id', v_sub_id, 'trial_end', v_trial_end);
END;
$$;

REVOKE ALL ON FUNCTION public.start_organisation_trial(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_organisation_trial(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_subscription_checkout_invoice(
  p_organisation_id UUID,
  p_plan_id UUID,
  p_billing_interval TEXT,
  p_coupon_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_org RECORD;
  v_plan RECORD;
  v_settings RECORD;
  v_coupon RECORD;
  v_sub_id UUID;
  v_inv_id UUID;
  v_inv_number TEXT;
  v_next_seq INTEGER;
  v_subtotal NUMERIC(12,2);
  v_discount NUMERIC(12,2) := 0.00;
  v_tax NUMERIC(12,2);
  v_total NUMERIC(12,2);
  v_period_end TIMESTAMPTZ;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  IF NOT (public.is_platform_admin() OR public.has_org_role(
    p_organisation_id,
    ARRAY['hotel_owner','restaurant_owner']::public.organisation_role[]
  )) THEN
    RAISE EXCEPTION 'Only organisation owners can manage subscription billing';
  END IF;

  SELECT * INTO v_org FROM public.organisations WHERE id = p_organisation_id;
  SELECT * INTO v_plan FROM public.subscription_plans WHERE id = p_plan_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Selected plan is not active'; END IF;

  v_subtotal := CASE WHEN p_billing_interval = 'annual' THEN v_plan.annual_price ELSE v_plan.monthly_price END;
  v_period_end := CASE WHEN p_billing_interval = 'annual' THEN NOW() + INTERVAL '1 year' ELSE NOW() + INTERVAL '1 month' END;

  IF NULLIF(trim(COALESCE(p_coupon_code, '')), '') IS NOT NULL THEN
    SELECT * INTO v_coupon
    FROM public.subscription_coupons
    WHERE upper(code) = upper(trim(p_coupon_code)) AND status = 'active'
    LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or expired promotional coupon'; END IF;
    IF v_coupon.usage_limit IS NOT NULL AND v_coupon.usage_count >= v_coupon.usage_limit THEN
      RAISE EXCEPTION 'Coupon usage limit reached';
    END IF;
    IF v_coupon.discount_type = 'percentage' THEN
      v_discount := ROUND(v_subtotal * v_coupon.discount_value / 100.0, 2);
    ELSE
      v_discount := LEAST(v_subtotal, v_coupon.discount_value);
    END IF;
  END IF;

  SELECT * INTO v_settings FROM public.platform_billing_settings LIMIT 1 FOR UPDATE;
  v_next_seq := COALESCE(v_settings.invoice_sequence, 1000) + 1;
  UPDATE public.platform_billing_settings SET invoice_sequence = v_next_seq WHERE id = v_settings.id;
  v_inv_number := v_settings.invoice_prefix || '-' || v_next_seq;

  v_tax := ROUND(GREATEST(0.00, v_subtotal - v_discount) * COALESCE(v_settings.tax_percentage, 18.00) / 100.0, 2);
  v_total := GREATEST(0.00, v_subtotal - v_discount) + v_tax;

  INSERT INTO public.organisation_subscriptions (
    organisation_id, plan_id, provider, billing_interval, subscription_status,
    current_period_start, current_period_end
  )
  VALUES (
    p_organisation_id, v_plan.id, 'razorpay', p_billing_interval, 'pending',
    NOW(), v_period_end
  )
  RETURNING id INTO v_sub_id;

  INSERT INTO public.subscription_invoices (
    organisation_id, subscription_id, invoice_number, plan_name_snapshot,
    subtotal, discount_amount, tax_amount, total_amount, currency,
    invoice_status, billing_period_start, billing_period_end,
    billing_details_snapshot, platform_entity_snapshot
  )
  VALUES (
    p_organisation_id, v_sub_id, v_inv_number, v_plan.name,
    v_subtotal, v_discount, v_tax, v_total, v_plan.currency,
    'open', NOW(), v_period_end,
    jsonb_build_object('name', v_org.name, 'legal_name', v_org.legal_name, 'gstin', v_org.gst_number, 'email', v_org.email),
    jsonb_build_object('legal_entity_name', v_settings.legal_entity_name, 'gstin', v_settings.gstin, 'address', v_settings.billing_address)
  )
  RETURNING id INTO v_inv_id;

  RETURN jsonb_build_object(
    'subscription_id', v_sub_id,
    'invoice_id', v_inv_id,
    'invoice_number', v_inv_number,
    'total_amount', v_total,
    'currency', v_plan.currency
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_subscription_checkout_invoice(UUID, UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_subscription_checkout_invoice(UUID, UUID, TEXT, TEXT) TO authenticated;
