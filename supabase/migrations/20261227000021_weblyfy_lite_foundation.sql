-- ============================================================================
-- WEBLYFY LITE — PART 01: Unified Business Modes & Simple Onboarding
-- ============================================================================

ALTER TABLE public.organisations
  ADD COLUMN IF NOT EXISTS business_mode TEXT NOT NULL DEFAULT 'pro'
    CHECK (business_mode IN ('lite', 'pro')),
  ADD COLUMN IF NOT EXISTS business_type TEXT NOT NULL DEFAULT 'restaurant'
    CHECK (
      business_type IN (
        'cafe', 'bakery', 'grocery', 'juice_shop', 'food_stall',
        'home_kitchen', 'salon', 'repair_shop', 'clothing_store',
        'local_services', 'restaurant', 'hotel', 'other'
      )
    ),
  ADD COLUMN IF NOT EXISTS interaction_mode TEXT NOT NULL DEFAULT 'ordering'
    CHECK (interaction_mode IN ('ordering', 'booking', 'both', 'enquiry')),
  ADD COLUMN IF NOT EXISTS enabled_modules JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_organisations_business_mode
  ON public.organisations(business_mode);

-- Atomic RPC for Weblyfy Lite onboarding (never grants platform_super_admin)
CREATE OR REPLACE FUNCTION public.create_lite_business_onboarding(
  p_business_name TEXT,
  p_owner_name TEXT,
  p_phone TEXT,
  p_email TEXT,
  p_business_type TEXT,
  p_interaction_mode TEXT,
  p_description TEXT DEFAULT NULL,
  p_address TEXT DEFAULT NULL,
  p_city TEXT DEFAULT NULL,
  p_postal_code TEXT DEFAULT NULL,
  p_logo_url TEXT DEFAULT NULL,
  p_hours JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_base_slug TEXT;
  v_slug TEXT;
  v_org_id UUID;
  v_outlet_id UUID;
  v_menu_id UUID;
  v_modules JSONB;
  v_hr JSONB;
  v_day INTEGER;
  v_open TEXT;
  v_close TEXT;
  v_is_open BOOLEAN;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_business_name IS NULL OR char_length(trim(p_business_name)) < 2 THEN
    RAISE EXCEPTION 'Business name must be at least 2 characters';
  END IF;

  IF p_business_type NOT IN (
    'cafe', 'bakery', 'grocery', 'juice_shop', 'food_stall',
    'home_kitchen', 'salon', 'repair_shop', 'clothing_store',
    'local_services', 'other'
  ) THEN
    RAISE EXCEPTION 'Invalid Lite business type';
  END IF;

  IF p_interaction_mode NOT IN ('ordering', 'booking', 'both', 'enquiry') THEN
    RAISE EXCEPTION 'Invalid customer interaction mode';
  END IF;

  -- Update profile name/phone safely if provided
  UPDATE public.profiles
  SET
    full_name = COALESCE(NULLIF(trim(p_owner_name), ''), full_name),
    phone = COALESCE(NULLIF(trim(p_phone), ''), phone),
    updated_at = NOW()
  WHERE id = v_user_id;

  v_base_slug := regexp_replace(lower(trim(p_business_name)), '[^a-z0-9]+', '-', 'g');
  v_base_slug := regexp_replace(v_base_slug, '(^-+|-+$)', '', 'g');
  IF char_length(v_base_slug) < 2 THEN
    v_base_slug := 'business';
  END IF;
  v_slug := v_base_slug || '-' || substr(encode(gen_random_bytes(3), 'hex'), 1, 6);

  v_modules := jsonb_build_object(
    'catalogue', true,
    'ordering', p_interaction_mode IN ('ordering', 'both'),
    'bookings', p_interaction_mode IN ('booking', 'both'),
    'enquiries', p_interaction_mode = 'enquiry' OR p_interaction_mode = 'both',
    'qr_storefront', true
  );

  INSERT INTO public.organisations (
    name, slug, organisation_type, status, logo_url,
    description, category, email, phone,
    city, full_address, postal_code,
    business_mode, business_type, interaction_mode, enabled_modules
  )
  VALUES (
    trim(p_business_name),
    v_slug,
    'independent_restaurant',
    'approved',
    NULLIF(trim(COALESCE(p_logo_url, '')), ''),
    NULLIF(trim(COALESCE(p_description, '')), ''),
    p_business_type,
    NULLIF(trim(COALESCE(p_email, '')), ''),
    NULLIF(trim(COALESCE(p_phone, '')), ''),
    NULLIF(trim(COALESCE(p_city, '')), ''),
    NULLIF(trim(COALESCE(p_address, '')), ''),
    NULLIF(trim(COALESCE(p_postal_code, '')), ''),
    'lite',
    p_business_type,
    p_interaction_mode,
    v_modules
  )
  RETURNING id INTO v_org_id;

  INSERT INTO public.memberships (user_id, organisation_id, role, status)
  VALUES (v_user_id, v_org_id, 'restaurant_owner', 'active');

  -- Transparent background default outlet so shared ordering/QR/catalogue work cleanly
  INSERT INTO public.restaurant_outlets (
    organisation_id, name, slug, outlet_type, address, city, postal_code, phone, email, status
  )
  VALUES (
    v_org_id,
    trim(p_business_name),
    'main',
    'Other',
    NULLIF(trim(COALESCE(p_address, '')), ''),
    NULLIF(trim(COALESCE(p_city, '')), ''),
    NULLIF(trim(COALESCE(p_postal_code, '')), ''),
    NULLIF(trim(COALESCE(p_phone, '')), ''),
    NULLIF(trim(COALESCE(p_email, '')), ''),
    'active'
  )
  RETURNING id INTO v_outlet_id;

  INSERT INTO public.outlet_settings (outlet_id)
  VALUES (v_outlet_id)
  ON CONFLICT (outlet_id) DO NOTHING;

  -- Save weekly business hours
  IF p_hours IS NOT NULL AND jsonb_typeof(p_hours) = 'array' THEN
    FOR v_hr IN SELECT * FROM jsonb_array_elements(p_hours)
    LOOP
      v_day := (v_hr->>'dayOfWeek')::INTEGER;
      v_is_open := COALESCE((v_hr->>'isOpen')::BOOLEAN, true);
      v_open := COALESCE(NULLIF(trim(v_hr->>'openTime'), ''), '09:00');
      v_close := COALESCE(NULLIF(trim(v_hr->>'closeTime'), ''), '21:00');
      IF v_day BETWEEN 0 AND 6 THEN
        INSERT INTO public.outlet_business_hours (outlet_id, day_of_week, is_open, slots)
        VALUES (
          v_outlet_id,
          v_day,
          v_is_open,
          CASE WHEN v_is_open THEN jsonb_build_array(jsonb_build_object('open', v_open, 'close', v_close)) ELSE '[]'::jsonb END
        )
        ON CONFLICT (outlet_id, day_of_week) DO UPDATE
        SET is_open = EXCLUDED.is_open, slots = EXCLUDED.slots;
      END IF;
    END LOOP;
  END IF;

  -- Create default published catalogue container
  INSERT INTO public.menus (
    organisation_id, name, description, menu_type, status, display_order
  )
  VALUES (
    v_org_id,
    'Main Catalogue',
    'Default storefront products and services',
    'all_day',
    'published',
    0
  )
  RETURNING id INTO v_menu_id;

  INSERT INTO public.outlet_menu_assignments (outlet_id, menu_id, is_active)
  VALUES (v_outlet_id, v_menu_id, true)
  ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object(
    'organisation_id', v_org_id,
    'slug', v_slug,
    'outlet_id', v_outlet_id,
    'menu_id', v_menu_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_lite_business_onboarding(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_lite_business_onboarding(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB
) TO authenticated;
