-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 02: SUPER ADMIN FOUNDATION
-- Migration: 20261227000003_admin_foundation.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PROFILE ACCOUNT STATUS (for user suspension / reactivation)
-- ----------------------------------------------------------------------------

CREATE TYPE public.account_status AS ENUM (
  'active',
  'suspended'
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_status public.account_status NOT NULL DEFAULT 'active';

CREATE OR REPLACE FUNCTION public.guard_profile_account_status_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.account_status IS DISTINCT FROM OLD.account_status AND NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Only platform administrators can modify account status.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_account_status ON public.profiles;
CREATE TRIGGER trg_guard_profile_account_status
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_account_status_update();

-- ----------------------------------------------------------------------------
-- 2. ORGANISATION APPLICATIONS
-- ----------------------------------------------------------------------------

CREATE TYPE public.application_status AS ENUM (
  'pending',
  'under_review',
  'approved',
  'rejected'
);

CREATE TABLE public.organisation_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  applicant_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  business_name TEXT NOT NULL CHECK (char_length(trim(business_name)) >= 2),
  applicant_name TEXT NOT NULL CHECK (char_length(trim(applicant_name)) >= 2),
  email TEXT NOT NULL,
  phone TEXT,
  business_type public.organisation_type NOT NULL,
  outlet_count INTEGER NOT NULL DEFAULT 1 CHECK (outlet_count >= 1),
  submitted_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  status public.application_status NOT NULL DEFAULT 'pending',
  internal_notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_org_applications_status ON public.organisation_applications(status);
CREATE INDEX idx_org_applications_created_at ON public.organisation_applications(created_at DESC);

CREATE TRIGGER set_org_applications_updated_at
  BEFORE UPDATE ON public.organisation_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.organisation_applications ENABLE ROW LEVEL SECURITY;

-- Applicants can read their own applications; platform admins can read all
CREATE POLICY "applications_select_own_or_admin"
  ON public.organisation_applications
  FOR SELECT
  TO authenticated
  USING (
    applicant_user_id = auth.uid()
    OR public.is_platform_admin()
  );

-- Applicants can submit pending applications only (cannot set approved/reviewed)
CREATE POLICY "applications_insert_pending_only"
  ON public.organisation_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      applicant_user_id = auth.uid()
      AND status = 'pending'
      AND reviewed_by IS NULL
      AND reviewed_at IS NULL
    )
  );

-- Only platform admins can update (review/approve/reject) or delete applications
CREATE POLICY "applications_update_admin_only"
  ON public.organisation_applications
  FOR UPDATE
  TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "applications_delete_admin_only"
  ON public.organisation_applications
  FOR DELETE
  TO authenticated
  USING (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 3. PLATFORM ACTIVITY LOGS (Append-Only Audit Trail)
-- ----------------------------------------------------------------------------

CREATE TABLE public.platform_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  target_label TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_created_at ON public.platform_activity_logs(created_at DESC);
CREATE INDEX idx_activity_logs_action ON public.platform_activity_logs(action);

ALTER TABLE public.platform_activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "activity_logs_select_admin_only"
  ON public.platform_activity_logs
  FOR SELECT
  TO authenticated
  USING (public.is_platform_admin());

CREATE POLICY "activity_logs_insert_admin_only"
  ON public.platform_activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 4. PLATFORM SETTINGS (Singleton Configuration)
-- ----------------------------------------------------------------------------

CREATE TABLE public.platform_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  platform_name TEXT NOT NULL DEFAULT 'WEBLYFY',
  tagline TEXT NOT NULL DEFAULT 'One platform. Every table. Every order.',
  support_email TEXT NOT NULL DEFAULT 'support@weblyfy.in',
  default_currency TEXT NOT NULL DEFAULT 'INR',
  default_timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  allow_public_registration BOOLEAN NOT NULL DEFAULT true,
  require_application_approval BOOLEAN NOT NULL DEFAULT true,
  maintenance_mode BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

INSERT INTO public.platform_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "platform_settings_select_authenticated"
  ON public.platform_settings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "platform_settings_update_admin_only"
  ON public.platform_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 5. UPDATE ONBOARDING RPC TO RECORD APPLICATION & AUDIT LOG
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_organisation_with_owner(
  org_name TEXT,
  org_slug TEXT,
  org_type public.organisation_type
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_org_id UUID;
  v_owner_role public.organisation_role;
  v_profile public.profiles%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;

  v_owner_role := CASE
    WHEN org_type = 'hotel' THEN 'hotel_owner'::public.organisation_role
    ELSE 'restaurant_owner'::public.organisation_role
  END;

  INSERT INTO public.organisations (name, slug, organisation_type, status)
  VALUES (trim(org_name), lower(trim(org_slug)), org_type, 'pending')
  RETURNING id INTO v_org_id;

  INSERT INTO public.memberships (user_id, organisation_id, role, status)
  VALUES (v_user_id, v_org_id, v_owner_role, 'active');

  INSERT INTO public.organisation_applications (
    organisation_id,
    applicant_user_id,
    business_name,
    applicant_name,
    email,
    phone,
    business_type,
    outlet_count,
    status
  )
  VALUES (
    v_org_id,
    v_user_id,
    trim(org_name),
    COALESCE(NULLIF(trim(v_profile.full_name), ''), split_part(COALESCE(v_profile.email, ''), '@', 1), 'Owner'),
    COALESCE(v_profile.email, ''),
    v_profile.phone,
    org_type,
    1,
    'pending'
  );

  INSERT INTO public.platform_activity_logs (
    actor_id,
    actor_email,
    action,
    target_type,
    target_id,
    target_label,
    metadata
  )
  VALUES (
    v_user_id,
    COALESCE(v_profile.email, ''),
    'restaurant.registered',
    'organisation',
    v_org_id::text,
    trim(org_name),
    jsonb_build_object('organisation_type', org_type, 'slug', lower(trim(org_slug)))
  );

  RETURN v_org_id;
END;
$$;
