-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 04: ORGANISATION & OUTLET MANAGEMENT
-- Migration: 20261227000005_organisation_outlet_management.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. EXTEND organisations & restaurant_outlets
-- ----------------------------------------------------------------------------

ALTER TABLE public.organisations
  ADD COLUMN IF NOT EXISTS legal_name TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS website TEXT,
  ADD COLUMN IF NOT EXISTS year_established INTEGER,
  ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS full_address TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT,
  ADD COLUMN IF NOT EXISTS gst_number TEXT,
  ADD COLUMN IF NOT EXISTS fssai_number TEXT,
  ADD COLUMN IF NOT EXISTS registration_number TEXT;

ALTER TABLE public.restaurant_outlets
  ADD COLUMN IF NOT EXISTS outlet_type TEXT NOT NULL DEFAULT 'Fine Dining',
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS postal_code TEXT,
  ADD COLUMN IF NOT EXISTS opening_hours_summary TEXT DEFAULT '09:00 AM - 11:00 PM',
  ADD COLUMN IF NOT EXISTS table_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
  ADD COLUMN IF NOT EXISTS accent_color TEXT DEFAULT '#2563EB';

-- ----------------------------------------------------------------------------
-- 2. ORGANISATION BRANDING
-- ----------------------------------------------------------------------------

CREATE TABLE public.organisation_branding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL UNIQUE REFERENCES public.organisations(id) ON DELETE CASCADE,
  logo_url TEXT,
  cover_image_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#2563EB',
  secondary_color TEXT NOT NULL DEFAULT '#111827',
  instagram_url TEXT,
  facebook_url TEXT,
  twitter_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_org_branding_updated_at
  BEFORE UPDATE ON public.organisation_branding
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.organisation_branding ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_branding_select"
  ON public.organisation_branding FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.is_org_member(organisation_id)
  );

CREATE POLICY "org_branding_mutate_managers"
  ON public.organisation_branding FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  );

-- ----------------------------------------------------------------------------
-- 3. OUTLET BUSINESS HOURS & OUTLET SETTINGS
-- ----------------------------------------------------------------------------

CREATE TABLE public.outlet_business_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  is_open BOOLEAN NOT NULL DEFAULT true,
  slots JSONB NOT NULL DEFAULT '[{"open":"09:00","close":"23:00"}]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_outlet_day UNIQUE (outlet_id, day_of_week)
);

CREATE INDEX idx_outlet_hours_outlet_id ON public.outlet_business_hours(outlet_id);

CREATE TRIGGER set_outlet_hours_updated_at
  BEFORE UPDATE ON public.outlet_business_hours
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE public.outlet_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL UNIQUE REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  default_currency TEXT NOT NULL DEFAULT 'INR',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  language TEXT NOT NULL DEFAULT 'en',
  tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  tax_label TEXT NOT NULL DEFAULT 'GST',
  service_charge_enabled BOOLEAN NOT NULL DEFAULT false,
  service_charge_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  special_closed_dates JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_outlet_settings_updated_at
  BEFORE UPDATE ON public.outlet_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Helper functions for outlet-level RLS (non-recursive)
CREATE OR REPLACE FUNCTION public.is_outlet_member(p_outlet_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_outlets o
    INNER JOIN public.memberships m
      ON m.organisation_id = o.organisation_id
    WHERE o.id = p_outlet_id
      AND m.user_id = auth.uid()
      AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_outlet_role(
  p_outlet_id UUID,
  allowed_roles public.organisation_role[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_outlets o
    INNER JOIN public.memberships m
      ON m.organisation_id = o.organisation_id
    WHERE o.id = p_outlet_id
      AND m.user_id = auth.uid()
      AND m.status = 'active'
      AND m.role = ANY(allowed_roles)
  );
$$;

REVOKE ALL ON FUNCTION public.is_outlet_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_outlet_role(UUID, public.organisation_role[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_outlet_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_outlet_role(UUID, public.organisation_role[]) TO authenticated;

ALTER TABLE public.outlet_business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "outlet_hours_select"
  ON public.outlet_business_hours FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "outlet_hours_mutate"
  ON public.outlet_business_hours FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(
      outlet_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(
      outlet_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  );

CREATE POLICY "outlet_settings_select"
  ON public.outlet_settings FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "outlet_settings_mutate"
  ON public.outlet_settings FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(
      outlet_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(
      outlet_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  );

-- Auto-initialize 7-day hours & settings whenever an outlet is created
CREATE OR REPLACE FUNCTION public.init_outlet_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_day SMALLINT;
BEGIN
  INSERT INTO public.outlet_settings (outlet_id, timezone)
  VALUES (NEW.id, COALESCE(NULLIF(NEW.timezone, ''), 'Asia/Kolkata'))
  ON CONFLICT (outlet_id) DO NOTHING;

  FOR v_day IN 0..6 LOOP
    INSERT INTO public.outlet_business_hours (outlet_id, day_of_week, is_open, slots)
    VALUES (NEW.id, v_day, true, '[{"open":"09:00","close":"23:00"}]'::jsonb)
    ON CONFLICT (outlet_id, day_of_week) DO NOTHING;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_init_outlet_defaults ON public.restaurant_outlets;
CREATE TRIGGER trg_init_outlet_defaults
  AFTER INSERT ON public.restaurant_outlets
  FOR EACH ROW
  EXECUTE FUNCTION public.init_outlet_defaults();

-- ----------------------------------------------------------------------------
-- 4. STORAGE BUCKET FOR BRAND ASSETS (Logos & Cover Images)
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'brand-assets',
  'brand-assets',
  true,
  5242880, -- 5 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "brand_assets_public_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'brand-assets');

CREATE POLICY "brand_assets_org_upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'brand-assets'
    AND (
      public.is_platform_admin()
      OR public.has_org_role(
        ((storage.foldername(name))[1])::uuid,
        ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
      )
    )
  );

CREATE POLICY "brand_assets_org_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'brand-assets'
    AND (
      public.is_platform_admin()
      OR public.has_org_role(
        ((storage.foldername(name))[1])::uuid,
        ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
      )
    )
  );
