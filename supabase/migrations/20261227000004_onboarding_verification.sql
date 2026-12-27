-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 03: SELF-SERVICE ONBOARDING & VERIFICATION
-- Migration: 20261227000004_onboarding_verification.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------

CREATE TYPE public.onboarding_application_status AS ENUM (
  'draft',
  'submitted',
  'under_review',
  'more_info_required',
  'approved',
  'rejected'
);

CREATE TYPE public.restaurant_business_type AS ENUM (
  'independent_restaurant',
  'hotel',
  'cafe',
  'cloud_kitchen',
  'restaurant_chain',
  'bar_lounge',
  'other'
);

-- ----------------------------------------------------------------------------
-- 2. RESTAURANT APPLICATIONS
-- ----------------------------------------------------------------------------

CREATE TABLE public.restaurant_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organisation_id UUID REFERENCES public.organisations(id) ON DELETE SET NULL,
  status public.onboarding_application_status NOT NULL DEFAULT 'draft',

  -- Step 1: Business Information
  legal_business_name TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL DEFAULT '',
  business_type public.restaurant_business_type NOT NULL DEFAULT 'independent_restaurant',
  business_email TEXT NOT NULL DEFAULT '',
  business_phone TEXT NOT NULL DEFAULT '',
  website TEXT,
  year_established INTEGER,
  business_description TEXT,

  -- Step 2: Owner Information
  owner_full_name TEXT NOT NULL DEFAULT '',
  owner_email TEXT NOT NULL DEFAULT '',
  owner_phone TEXT NOT NULL DEFAULT '',
  owner_designation TEXT NOT NULL DEFAULT 'Owner',
  preferred_contact_method TEXT NOT NULL DEFAULT 'email',

  -- Step 3: Business Address
  country TEXT NOT NULL DEFAULT 'India',
  state TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  full_address TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',

  -- Step 4 & 6: Outlets & Terms
  outlet_count INTEGER NOT NULL DEFAULT 1 CHECK (outlet_count >= 1),
  terms_accepted BOOLEAN NOT NULL DEFAULT false,
  privacy_accepted BOOLEAN NOT NULL DEFAULT false,

  -- Review & Audit
  submitted_at TIMESTAMPTZ,
  review_notes TEXT,
  info_request_message TEXT,
  rejection_reason TEXT,
  applicant_response TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rest_apps_applicant ON public.restaurant_applications(applicant_user_id);
CREATE INDEX idx_rest_apps_status ON public.restaurant_applications(status);
CREATE INDEX idx_rest_apps_created_at ON public.restaurant_applications(created_at DESC);

CREATE TRIGGER set_rest_apps_updated_at
  BEFORE UPDATE ON public.restaurant_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. APPLICATION OUTLETS, DOCUMENTS, REVIEW HISTORY, NOTIFICATIONS
-- ----------------------------------------------------------------------------

CREATE TABLE public.restaurant_application_outlets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.restaurant_applications(id) ON DELETE CASCADE,
  outlet_name TEXT NOT NULL,
  outlet_type TEXT NOT NULL DEFAULT 'Dine-in',
  phone TEXT,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  opening_hours TEXT DEFAULT '09:00 AM - 11:00 PM',
  table_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rest_app_outlets_app_id ON public.restaurant_application_outlets(application_id);

CREATE TABLE public.restaurant_application_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.restaurant_applications(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  is_required BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rest_app_docs_app_id ON public.restaurant_application_documents(application_id);

CREATE TABLE public.application_review_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.restaurant_applications(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL,
  from_status public.onboarding_application_status,
  to_status public.onboarding_application_status NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_app_review_history_app_id ON public.application_review_history(application_id, created_at DESC);

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. SECURITY HELPERS & ANTI-ESCALATION TRIGGERS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.owns_restaurant_application(p_application_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_applications
    WHERE id = p_application_id
      AND applicant_user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_restaurant_application(p_application_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_applications
    WHERE id = p_application_id
      AND applicant_user_id = auth.uid()
      AND status IN ('draft', 'more_info_required')
  );
$$;

REVOKE ALL ON FUNCTION public.owns_restaurant_application(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_edit_restaurant_application(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owns_restaurant_application(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_restaurant_application(UUID) TO authenticated;

-- Prevent applicants from self-approving, self-rejecting, or altering review fields
CREATE OR REPLACE FUNCTION public.guard_restaurant_application_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_platform_admin() THEN
    RETURN NEW;
  END IF;

  IF OLD.applicant_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'You can only update your own application.';
  END IF;

  IF OLD.status NOT IN ('draft', 'more_info_required') THEN
    RAISE EXCEPTION 'Submitted or reviewed applications cannot be modified by the applicant.';
  END IF;

  IF NEW.status NOT IN ('draft', 'submitted') THEN
    RAISE EXCEPTION 'Applicants can only save drafts or submit applications.';
  END IF;

  IF NEW.organisation_id IS DISTINCT FROM OLD.organisation_id
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
     OR NEW.review_notes IS DISTINCT FROM OLD.review_notes THEN
    RAISE EXCEPTION 'Review fields are restricted to platform administrators.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_restaurant_application_update
  BEFORE UPDATE ON public.restaurant_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_restaurant_application_update();

-- ----------------------------------------------------------------------------
-- 5. RLS POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.restaurant_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_application_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_review_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- restaurant_applications
CREATE POLICY "rest_apps_select_own_or_admin"
  ON public.restaurant_applications FOR SELECT TO authenticated
  USING (applicant_user_id = auth.uid() OR public.is_platform_admin());

CREATE POLICY "rest_apps_insert_own"
  ON public.restaurant_applications FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      applicant_user_id = auth.uid()
      AND status IN ('draft', 'submitted')
      AND organisation_id IS NULL
      AND reviewed_by IS NULL
      AND reviewed_at IS NULL
    )
  );

CREATE POLICY "rest_apps_update_own_or_admin"
  ON public.restaurant_applications FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (applicant_user_id = auth.uid() AND status IN ('draft', 'more_info_required'))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (applicant_user_id = auth.uid() AND status IN ('draft', 'submitted'))
  );

-- restaurant_application_outlets
CREATE POLICY "rest_app_outlets_select"
  ON public.restaurant_application_outlets FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.owns_restaurant_application(application_id));

CREATE POLICY "rest_app_outlets_mutate"
  ON public.restaurant_application_outlets FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.can_edit_restaurant_application(application_id))
  WITH CHECK (public.is_platform_admin() OR public.can_edit_restaurant_application(application_id));

-- restaurant_application_documents
CREATE POLICY "rest_app_docs_select"
  ON public.restaurant_application_documents FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.owns_restaurant_application(application_id));

CREATE POLICY "rest_app_docs_insert"
  ON public.restaurant_application_documents FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (uploaded_by = auth.uid() AND public.can_edit_restaurant_application(application_id))
  );

CREATE POLICY "rest_app_docs_delete"
  ON public.restaurant_application_documents FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR public.can_edit_restaurant_application(application_id));

-- application_review_history
CREATE POLICY "app_history_select"
  ON public.application_review_history FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.owns_restaurant_application(application_id));

CREATE POLICY "app_history_insert"
  ON public.application_review_history FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (actor_id = auth.uid() AND public.owns_restaurant_application(application_id))
  );

-- notifications
CREATE POLICY "notifications_select_own"
  ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin());

CREATE POLICY "notifications_update_own"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "notifications_insert_authorised"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 6. PRIVATE SUPABASE STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'application-documents',
  'application-documents',
  false,
  10485760, -- 10 MB per file
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Applicants can upload/read/delete files inside their own <auth.uid()>/ folder
CREATE POLICY "storage_app_docs_insert_own"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'application-documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "storage_app_docs_select_own_or_admin"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'application-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

CREATE POLICY "storage_app_docs_delete_own_or_admin"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'application-documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_platform_admin()
    )
  );

-- ----------------------------------------------------------------------------
-- 7. ATOMIC APPROVAL TRANSACTION FUNCTION
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.approve_restaurant_application(
  p_application_id UUID,
  p_review_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_admin_email TEXT;
  v_app public.restaurant_applications%ROWTYPE;
  v_org_id UUID;
  v_org_type public.organisation_type;
  v_owner_role public.organisation_role;
  v_base_slug TEXT;
  v_slug TEXT;
  v_outlet RECORD;
  v_outlet_slug TEXT;
  v_idx INTEGER := 0;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Platform Super Admin privileges required.';
  END IF;

  SELECT email INTO v_admin_email FROM public.profiles WHERE id = v_admin_id;

  SELECT * INTO v_app
  FROM public.restaurant_applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found.';
  END IF;

  -- Idempotency guard: prevent duplicate orgs/memberships if retried
  IF v_app.status = 'approved' AND v_app.organisation_id IS NOT NULL THEN
    RETURN v_app.organisation_id;
  END IF;

  IF v_app.status NOT IN ('submitted', 'under_review', 'more_info_required') THEN
    RAISE EXCEPTION 'Application in status % cannot be approved.', v_app.status;
  END IF;

  v_org_type := CASE
    WHEN v_app.business_type IN ('hotel', 'restaurant_chain') THEN 'hotel'::public.organisation_type
    ELSE 'independent_restaurant'::public.organisation_type
  END;

  v_owner_role := CASE
    WHEN v_org_type = 'hotel' THEN 'hotel_owner'::public.organisation_role
    ELSE 'restaurant_owner'::public.organisation_role
  END;

  v_base_slug := regexp_replace(
    lower(COALESCE(NULLIF(trim(v_app.display_name), ''), v_app.legal_business_name, 'weblyfy-org')),
    '[^a-z0-9]+',
    '-',
    'g'
  );
  v_base_slug := trim(BOTH '-' FROM v_base_slug);
  IF v_base_slug = '' THEN
    v_base_slug := 'weblyfy-org';
  END IF;

  v_slug := v_base_slug;
  IF EXISTS (SELECT 1 FROM public.organisations WHERE slug = v_slug) THEN
    v_slug := v_base_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  END IF;

  -- 1. Create active approved organisation
  INSERT INTO public.organisations (name, slug, organisation_type, status)
  VALUES (
    COALESCE(NULLIF(trim(v_app.display_name), ''), trim(v_app.legal_business_name)),
    v_slug,
    v_org_type,
    'approved'
  )
  RETURNING id INTO v_org_id;

  -- 2. Assign applicant as organisation owner (idempotent)
  INSERT INTO public.memberships (user_id, organisation_id, role, status)
  VALUES (v_app.applicant_user_id, v_org_id, v_owner_role, 'active')
  ON CONFLICT (user_id, organisation_id) DO UPDATE
    SET role = EXCLUDED.role,
        status = 'active';

  -- 3. Create registered outlets
  FOR v_outlet IN
    SELECT * FROM public.restaurant_application_outlets
    WHERE application_id = p_application_id
    ORDER BY created_at ASC
  LOOP
    v_idx := v_idx + 1;
    v_outlet_slug := regexp_replace(lower(v_outlet.outlet_name), '[^a-z0-9]+', '-', 'g');
    v_outlet_slug := trim(BOTH '-' FROM v_outlet_slug);
    IF v_outlet_slug = '' THEN
      v_outlet_slug := 'outlet-' || v_idx;
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.restaurant_outlets
      WHERE organisation_id = v_org_id AND slug = v_outlet_slug
    ) THEN
      v_outlet_slug := v_outlet_slug || '-' || v_idx;
    END IF;

    INSERT INTO public.restaurant_outlets (
      organisation_id,
      name,
      slug,
      address,
      city,
      state,
      country,
      phone,
      status
    )
    VALUES (
      v_org_id,
      v_outlet.outlet_name,
      v_outlet_slug,
      v_outlet.address,
      COALESCE(NULLIF(trim(v_outlet.city), ''), v_app.city),
      v_app.state,
      v_app.country,
      COALESCE(NULLIF(trim(v_outlet.phone), ''), v_app.business_phone),
      'active'
    );
  END LOOP;

  -- 4. Update application record
  UPDATE public.restaurant_applications
  SET status = 'approved',
      organisation_id = v_org_id,
      review_notes = COALESCE(p_review_notes, review_notes),
      reviewed_by = v_admin_id,
      reviewed_at = NOW()
  WHERE id = p_application_id;

  -- 5. Review history
  INSERT INTO public.application_review_history (
    application_id,
    actor_id,
    actor_role,
    from_status,
    to_status,
    note
  )
  VALUES (
    p_application_id,
    v_admin_id,
    'platform_super_admin',
    v_app.status,
    'approved',
    COALESCE(p_review_notes, 'Application approved and workspace provisioned.')
  );

  -- 6. Audit log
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
    v_admin_id,
    COALESCE(v_admin_email, 'admin@weblyfy.in'),
    'application.approved',
    'restaurant_application',
    p_application_id::text,
    COALESCE(NULLIF(trim(v_app.display_name), ''), v_app.legal_business_name),
    jsonb_build_object(
      'organisation_id', v_org_id,
      'outlets_provisioned', v_idx
    )
  );

  -- 7. Notify applicant
  INSERT INTO public.notifications (
    user_id,
    event_type,
    title,
    message,
    action_url,
    metadata
  )
  VALUES (
    v_app.applicant_user_id,
    'application.approved',
    'Application Approved — Workspace Ready',
    format('Your hospitality application for %s has been approved. Your organisation and %s outlet(s) are now active.',
      COALESCE(NULLIF(trim(v_app.display_name), ''), v_app.legal_business_name),
      v_idx
    ),
    '/overview',
    jsonb_build_object('application_id', p_application_id, 'organisation_id', v_org_id)
  );

  RETURN v_org_id;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_restaurant_application(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_restaurant_application(UUID, TEXT) TO authenticated;
