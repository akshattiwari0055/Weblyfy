-- ============================================================================
-- WEBLYFY LITE — PART 02: Digital Business Card, Storefront & QR System
-- ============================================================================

-- 1. Business Page Settings (1-to-1 with organisations)
CREATE TABLE IF NOT EXISTS public.business_page_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL UNIQUE REFERENCES public.organisations(id) ON DELETE CASCADE,
  is_published BOOLEAN NOT NULL DEFAULT true,
  temporarily_unavailable BOOLEAN NOT NULL DEFAULT false,
  accepting_orders BOOLEAN NOT NULL DEFAULT true,
  accepting_bookings BOOLEAN NOT NULL DEFAULT true,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT false,
  whatsapp_number TEXT,
  display_style TEXT NOT NULL DEFAULT 'modern' CHECK (display_style IN ('modern', 'minimal', 'warm')),
  accent_color TEXT NOT NULL DEFAULT '#E62E4D',
  cover_image_url TEXT,
  hide_out_of_stock BOOLEAN NOT NULL DEFAULT false,
  featured_item_ids UUID[] NOT NULL DEFAULT '{}'::uuid[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Slug History (preserves old /b/[slug] URLs via redirect)
CREATE TABLE IF NOT EXISTS public.business_slug_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  old_slug TEXT NOT NULL UNIQUE,
  new_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_slug_history_old ON public.business_slug_history(old_slug);

-- 3. Business QR Tokens (supports revocation & regeneration)
CREATE TABLE IF NOT EXISTS public.business_qr_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  qr_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(12), 'hex'),
  poster_template TEXT NOT NULL DEFAULT 'branded' CHECK (poster_template IN ('minimal', 'marketing', 'branded')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_business_qr_org ON public.business_qr_tokens(organisation_id, is_active);

-- 4. RLS Policies
ALTER TABLE public.business_page_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_slug_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_qr_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bps_org_member" ON public.business_page_settings;
CREATE POLICY "bps_org_member" ON public.business_page_settings
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS "bsh_org_member" ON public.business_slug_history;
CREATE POLICY "bsh_org_member" ON public.business_slug_history
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS "bqr_org_member" ON public.business_qr_tokens;
CREATE POLICY "bqr_org_member" ON public.business_qr_tokens
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

-- 5. Public Storefront Resolution RPC (only returns approved + published businesses)
CREATE OR REPLACE FUNCTION public.get_public_business_page(p_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_slug TEXT := lower(trim(COALESCE(p_slug, '')));
  v_redirect_slug TEXT;
  v_org RECORD;
  v_outlet RECORD;
  v_settings RECORD;
  v_branding RECORD;
  v_hours JSONB;
  v_categories JSONB;
  v_items JSONB;
BEGIN
  IF v_clean_slug = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_org
  FROM public.organisations
  WHERE slug = v_clean_slug
    AND status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    -- Check slug history for 308 redirect
    SELECT o.slug INTO v_redirect_slug
    FROM public.business_slug_history h
    INNER JOIN public.organisations o ON o.id = h.organisation_id
    WHERE h.old_slug = v_clean_slug
      AND o.status = 'approved'
    ORDER BY h.created_at DESC
    LIMIT 1;

    IF v_redirect_slug IS NOT NULL THEN
      RETURN jsonb_build_object('redirect_slug', v_redirect_slug);
    END IF;
    RETURN NULL;
  END IF;

  SELECT * INTO v_settings
  FROM public.business_page_settings
  WHERE organisation_id = v_org.id
  LIMIT 1;

  IF FOUND AND v_settings.is_published = false THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_branding
  FROM public.organisation_branding
  WHERE organisation_id = v_org.id
  LIMIT 1;

  SELECT * INTO v_outlet
  FROM public.restaurant_outlets
  WHERE organisation_id = v_org.id
    AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_outlet.id IS NOT NULL THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'day_of_week', h.day_of_week,
          'is_open', h.is_open,
          'slots', h.slots
        ) ORDER BY h.day_of_week
      ),
      '[]'::jsonb
    ) INTO v_hours
    FROM public.outlet_business_hours h
    WHERE h.outlet_id = v_outlet.id;
  ELSE
    v_hours := '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', mc.id,
        'name', mc.name,
        'description', mc.description,
        'display_order', mc.display_order
      ) ORDER BY mc.display_order, mc.created_at
    ),
    '[]'::jsonb
  ) INTO v_categories
  FROM public.menu_categories mc
  INNER JOIN public.menus m ON m.id = mc.menu_id
  WHERE mc.organisation_id = v_org.id
    AND mc.is_active = true
    AND m.status = 'published';

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', mi.id,
        'category_id', mi.category_id,
        'name', mi.name,
        'short_description', mi.short_description,
        'image_url', mi.image_url,
        'base_price', mi.base_price,
        'discounted_price', mi.discounted_price,
        'is_available', mi.is_available,
        'availability_status', mi.availability_status,
        'tags', mi.tags,
        'is_featured', (mi.id = ANY(COALESCE(v_settings.featured_item_ids, '{}'::uuid[])))
      ) ORDER BY mi.display_order, mi.created_at
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.menu_items mi
  INNER JOIN public.menus m ON m.id = mi.menu_id
  WHERE mi.organisation_id = v_org.id
    AND m.status = 'published';

  RETURN jsonb_build_object(
    'name', v_org.name,
    'slug', v_org.slug,
    'business_mode', v_org.business_mode,
    'business_type', v_org.business_type,
    'interaction_mode', v_org.interaction_mode,
    'verified', (v_org.status = 'approved'),
    'description', v_org.description,
    'logo_url', COALESCE(v_branding.logo_url, v_org.logo_url),
    'cover_image_url', COALESCE(v_settings.cover_image_url, v_branding.cover_image_url),
    'accent_color', COALESCE(v_settings.accent_color, v_branding.primary_color, '#E62E4D'),
    'display_style', COALESCE(v_settings.display_style, 'modern'),
    'temporarily_unavailable', COALESCE(v_settings.temporarily_unavailable, false),
    'accepting_orders', COALESCE(v_settings.accepting_orders, true),
    'accepting_bookings', COALESCE(v_settings.accepting_bookings, true),
    'whatsapp_enabled', COALESCE(v_settings.whatsapp_enabled, false),
    'whatsapp_number', v_settings.whatsapp_number,
    'hide_out_of_stock', COALESCE(v_settings.hide_out_of_stock, false),
    'phone', COALESCE(v_org.phone, v_outlet.phone),
    'website', v_org.website,
    'address', COALESCE(v_org.full_address, v_outlet.address),
    'city', COALESCE(v_org.city, v_outlet.city),
    'postal_code', COALESCE(v_org.postal_code, v_outlet.postal_code),
    'timezone', COALESCE(v_outlet.timezone, 'Asia/Kolkata'),
    'instagram_url', v_branding.instagram_url,
    'facebook_url', v_branding.facebook_url,
    'hours', v_hours,
    'categories', v_categories,
    'items', v_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_business_page(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_business_page(TEXT) TO anon, authenticated;
