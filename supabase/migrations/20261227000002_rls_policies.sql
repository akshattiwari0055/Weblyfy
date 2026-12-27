-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 01: ROW LEVEL SECURITY & ACCESS HELPERS
-- Migration: 20261227000002_rls_policies.sql
-- ============================================================================
-- Security Design Principles:
-- 1. RLS is enabled on EVERY exposed application table.
-- 2. Non-recursive SECURITY DEFINER helper functions evaluate auth.uid()
--    directly inside the function body so callers cannot probe other users.
-- 3. Platform admin privileges are stored in `platform_admins` with NO
--    client-side INSERT/UPDATE/DELETE policies.
-- 4. Organisation status transitions (pending -> approved/rejected/suspended)
--    are guarded by a BEFORE UPDATE trigger so org owners cannot self-approve.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ENABLE RLS ON ALL TABLES
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 2. NON-RECURSIVE SECURITY DEFINER HELPER FUNCTIONS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins
    WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(target_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships
    WHERE organisation_id = target_org_id
      AND user_id = auth.uid()
      AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(
  target_org_id UUID,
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
    FROM public.memberships
    WHERE organisation_id = target_org_id
      AND user_id = auth.uid()
      AND status = 'active'
      AND role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_org_with(target_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.memberships m_self
    INNER JOIN public.memberships m_other
      ON m_self.organisation_id = m_other.organisation_id
    WHERE m_self.user_id = auth.uid()
      AND m_self.status = 'active'
      AND m_other.user_id = target_user_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_org_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_org_role(UUID, public.organisation_role[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.shares_org_with(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_org_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(UUID, public.organisation_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_org_with(UUID) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. PRIVILEGE ESCALATION GUARDS (TRIGGERS)
-- ----------------------------------------------------------------------------

-- Prevent non-platform-admins from altering organisation status
CREATE OR REPLACE FUNCTION public.guard_organisation_status_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Only platform administrators can modify organisation status.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_organisation_status
  BEFORE UPDATE ON public.organisations
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_organisation_status_update();

-- Prevent managers from assigning owner-level roles
CREATE OR REPLACE FUNCTION public.guard_membership_role_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_platform_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IN ('hotel_owner', 'restaurant_owner') THEN
    IF NOT public.has_org_role(
      NEW.organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    ) THEN
      RAISE EXCEPTION 'Only organisation owners or platform admins can assign owner roles.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_membership_role
  BEFORE INSERT OR UPDATE ON public.memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_membership_role_assignment();

-- ----------------------------------------------------------------------------
-- 4. RLS POLICIES: platform_admins
-- ----------------------------------------------------------------------------

-- Users can only check their own platform_admin record (no self-promotion possible)
CREATE POLICY "platform_admins_select_self"
  ON public.platform_admins
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- No INSERT, UPDATE, DELETE policies for authenticated/anon roles.

-- ----------------------------------------------------------------------------
-- 5. RLS POLICIES: profiles
-- ----------------------------------------------------------------------------

CREATE POLICY "profiles_select_authorised"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_platform_admin()
    OR public.shares_org_with(id)
  );

CREATE POLICY "profiles_update_self_or_admin"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_platform_admin())
  WITH CHECK (id = auth.uid() OR public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 6. RLS POLICIES: organisations
-- ----------------------------------------------------------------------------

CREATE POLICY "organisations_select_member_or_admin"
  ON public.organisations
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_admin()
    OR public.is_org_member(id)
  );

-- Only platform admins can insert directly; standard users use create_organisation_with_owner RPC
CREATE POLICY "organisations_insert_admin"
  ON public.organisations
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "organisations_update_owner_or_admin"
  ON public.organisations
  FOR UPDATE
  TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(
      id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(
      id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    )
  );

CREATE POLICY "organisations_delete_admin"
  ON public.organisations
  FOR DELETE
  TO authenticated
  USING (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 7. RLS POLICIES: memberships
-- ----------------------------------------------------------------------------

CREATE POLICY "memberships_select_authorised"
  ON public.memberships
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  );

CREATE POLICY "memberships_insert_authorised"
  ON public.memberships
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
    )
  );

CREATE POLICY "memberships_update_authorised"
  ON public.memberships
  FOR UPDATE
  TO authenticated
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

CREATE POLICY "memberships_delete_authorised"
  ON public.memberships
  FOR DELETE
  TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    )
  );

-- ----------------------------------------------------------------------------
-- 8. RLS POLICIES: restaurant_outlets
-- ----------------------------------------------------------------------------

CREATE POLICY "outlets_select_member_or_admin"
  ON public.restaurant_outlets
  FOR SELECT
  TO authenticated
  USING (
    public.is_platform_admin()
    OR public.is_org_member(organisation_id)
  );

CREATE POLICY "outlets_insert_owner_or_admin"
  ON public.restaurant_outlets
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    )
  );

CREATE POLICY "outlets_update_manager_or_above"
  ON public.restaurant_outlets
  FOR UPDATE
  TO authenticated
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

CREATE POLICY "outlets_delete_owner_or_admin"
  ON public.restaurant_outlets
  FOR DELETE
  TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(
      organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    )
  );

-- ----------------------------------------------------------------------------
-- 9. ATOMIC ORGANISATION ONBOARDING RPC
-- ----------------------------------------------------------------------------
-- Allows an authenticated user to register a new pending organisation and
-- atomically receive the corresponding owner membership without opening
-- raw INSERT access on organisations/memberships.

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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_owner_role := CASE
    WHEN org_type = 'hotel' THEN 'hotel_owner'::public.organisation_role
    ELSE 'restaurant_owner'::public.organisation_role
  END;

  INSERT INTO public.organisations (name, slug, organisation_type, status)
  VALUES (trim(org_name), lower(trim(org_slug)), org_type, 'pending')
  RETURNING id INTO v_org_id;

  -- Temporarily bypass guard trigger? No, v_owner_role is inserted by SECURITY DEFINER
  -- Wait: guard_membership_role_assignment checks has_org_role which would be false
  -- for the first member! Let's handle first-owner bootstrap cleanly:
  -- We can check if the org has 0 memberships inside guard_membership_role_assignment,
  -- or only enforce guard when called outside this RPC. Even simpler: in
  -- guard_membership_role_assignment, allow if no memberships exist yet for that org
  -- AND NEW.user_id = auth.uid()!
  INSERT INTO public.memberships (user_id, organisation_id, role, status)
  VALUES (v_user_id, v_org_id, v_owner_role, 'active');

  RETURN v_org_id;
END;
$$;

-- Update guard_membership_role_assignment to allow initial owner bootstrap
CREATE OR REPLACE FUNCTION public.guard_membership_role_assignment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_has_existing_members BOOLEAN;
BEGIN
  IF public.is_platform_admin() THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.memberships WHERE organisation_id = NEW.organisation_id
  ) INTO v_has_existing_members;

  -- Allow initial owner creation during atomic onboarding RPC
  IF NOT v_has_existing_members AND NEW.user_id = auth.uid() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IN ('hotel_owner', 'restaurant_owner') THEN
    IF NOT public.has_org_role(
      NEW.organisation_id,
      ARRAY['hotel_owner', 'restaurant_owner']::public.organisation_role[]
    ) THEN
      RAISE EXCEPTION 'Only organisation owners or platform admins can assign owner roles.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organisation_with_owner(TEXT, TEXT, public.organisation_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_organisation_with_owner(TEXT, TEXT, public.organisation_type) TO authenticated;
