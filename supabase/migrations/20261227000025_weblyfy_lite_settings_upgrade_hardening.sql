-- ============================================================================
-- WEBLYFY — PART 05: Business Settings, Lite-to-Pro Upgrade & Hardening
-- ============================================================================

-- 1. Extend business_page_settings for checklist, min order & notification preferences
ALTER TABLE public.business_page_settings
  ADD COLUMN IF NOT EXISTS setup_checklist_dismissed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS minimum_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (minimum_order_amount >= 0),
  ADD COLUMN IF NOT EXISTS notification_preferences JSONB NOT NULL DEFAULT '{"new_order":true,"new_booking":true,"cancellations":true,"payments":true,"sound":true}'::jsonb;

-- 2. Performance indexes for Lite owner queries
CREATE INDEX IF NOT EXISTS idx_orders_org_lite_status_created
  ON public.orders(organisation_id, lite_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lite_bookings_org_status_date
  ON public.lite_bookings(organisation_id, status, booking_date);

-- 3. Safe Lite-to-Pro Upgrade RPC (preserves all existing business data, URL & QR)
CREATE OR REPLACE FUNCTION public.upgrade_lite_to_pro(
  p_organisation_id UUID,
  p_plan_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_org RECORD;
  v_has_valid_sub BOOLEAN := false;
  v_modules JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.is_platform_admin() OR EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organisation_id = p_organisation_id
        AND m.user_id = v_user_id
        AND m.status = 'active'
        AND m.role IN ('restaurant_owner', 'hotel_owner')
    )
  ) THEN
    RAISE EXCEPTION 'Only the business owner can upgrade this organisation';
  END IF;

  SELECT * INTO v_org
  FROM public.organisations
  WHERE id = p_organisation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Organisation not found';
  END IF;

  -- Require an active or trialing subscription (or start trial if plan supplied)
  SELECT EXISTS (
    SELECT 1 FROM public.organisation_subscriptions s
    WHERE s.organisation_id = p_organisation_id
      AND s.subscription_status IN ('active', 'trialing')
  ) INTO v_has_valid_sub;

  IF NOT v_has_valid_sub AND p_plan_id IS NOT NULL THEN
    PERFORM public.start_organisation_trial(p_organisation_id, p_plan_id);
    v_has_valid_sub := true;
  END IF;

  IF NOT v_has_valid_sub AND NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'An active subscription or trial is required to upgrade to Weblyfy Pro';
  END IF;

  v_modules := COALESCE(v_org.enabled_modules, '{}'::jsonb) || jsonb_build_object(
    'tables', true,
    'kds', true,
    'pos', true,
    'staff', true,
    'inventory', true,
    'crm', true,
    'analytics', true
  );

  UPDATE public.organisations
  SET business_mode = 'pro',
      enabled_modules = v_modules,
      updated_at = NOW()
  WHERE id = p_organisation_id;

  INSERT INTO public.platform_activity_logs (
    actor_id, action, target_type, target_id, details
  )
  VALUES (
    v_user_id,
    'lite_upgraded_to_pro',
    'organisation',
    p_organisation_id,
    jsonb_build_object('previous_mode', v_org.business_mode, 'slug', v_org.slug)
  );

  RETURN jsonb_build_object(
    'success', true,
    'business_mode', 'pro',
    'slug', v_org.slug
  );
END;
$$;

REVOKE ALL ON FUNCTION public.upgrade_lite_to_pro(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upgrade_lite_to_pro(UUID, UUID) TO authenticated;
