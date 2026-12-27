-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 11: STAFF MANAGEMENT SYSTEM
-- Migration: 20261227000011_staff_management.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Custom Organisation Roles
CREATE TABLE IF NOT EXISTS public.custom_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  base_role public.organisation_role NOT NULL DEFAULT 'waiter',
  permissions TEXT[] NOT NULL DEFAULT '{}',
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_custom_role_org_name UNIQUE (organisation_id, name)
);

CREATE TRIGGER set_custom_roles_updated_at
  BEFORE UPDATE ON public.custom_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 2. Employee Profiles
CREATE TABLE IF NOT EXISTS public.employee_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  membership_id UUID REFERENCES public.memberships(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  employee_code TEXT NOT NULL,
  job_title TEXT NOT NULL DEFAULT 'Staff',
  department TEXT NOT NULL DEFAULT 'Operations',
  employment_type TEXT NOT NULL DEFAULT 'full_time'
    CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'temporary', 'intern')),
  joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
  employment_status TEXT NOT NULL DEFAULT 'invited'
    CHECK (employment_status IN ('invited', 'active', 'on_leave', 'suspended', 'inactive')),
  reporting_manager_id UUID REFERENCES public.employee_profiles(id) ON DELETE SET NULL,
  custom_role_id UUID REFERENCES public.custom_roles(id) ON DELETE SET NULL,
  emergency_contact TEXT,
  salary_monthly NUMERIC(12,2) CHECK (salary_monthly IS NULL OR salary_monthly >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_employee_org_code UNIQUE (organisation_id, employee_code),
  CONSTRAINT uq_employee_org_email UNIQUE (organisation_id, email)
);

CREATE INDEX IF NOT EXISTS idx_employee_profiles_org_status
  ON public.employee_profiles(organisation_id, employment_status);
CREATE INDEX IF NOT EXISTS idx_employee_profiles_profile
  ON public.employee_profiles(profile_id);

CREATE TRIGGER set_employee_profiles_updated_at
  BEFORE UPDATE ON public.employee_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3. Multi-Outlet Staff Assignments
CREATE TABLE IF NOT EXISTS public.employee_outlet_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  employee_profile_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  role public.organisation_role NOT NULL DEFAULT 'waiter',
  custom_role_id UUID REFERENCES public.custom_roles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_employee_outlet
  ON public.employee_outlet_assignments(employee_profile_id, outlet_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_employee_outlet_assignments_outlet
  ON public.employee_outlet_assignments(outlet_id, status);

-- 4. Staff Invitations (stores hashed token only; never raw secret)
CREATE TABLE IF NOT EXISTS public.staff_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  employee_profile_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_role public.organisation_role NOT NULL,
  invited_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  accepted_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_invitations_org_status
  ON public.staff_invitations(organisation_id, status);

-- 5. Staff Shifts & Shift Assignments (supports overnight shifts)
CREATE TABLE IF NOT EXISTS public.staff_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  shift_name TEXT NOT NULL CHECK (char_length(trim(shift_name)) >= 2),
  template_type TEXT NOT NULL DEFAULT 'custom'
    CHECK (template_type IN ('morning', 'afternoon', 'evening', 'night', 'custom')),
  department TEXT NOT NULL DEFAULT 'Operations',
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  break_minutes INTEGER NOT NULL DEFAULT 30 CHECK (break_minutes >= 0 AND break_minutes <= 240),
  min_staff_required INTEGER NOT NULL DEFAULT 1 CHECK (min_staff_required >= 1),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'cancelled', 'completed')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_shift_time_range CHECK (end_at > start_at)
);

CREATE INDEX IF NOT EXISTS idx_staff_shifts_outlet_start
  ON public.staff_shifts(outlet_id, start_at);

CREATE TRIGGER set_staff_shifts_updated_at
  BEFORE UPDATE ON public.staff_shifts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.staff_shift_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id UUID NOT NULL REFERENCES public.staff_shifts(id) ON DELETE CASCADE,
  employee_profile_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  assignment_status TEXT NOT NULL DEFAULT 'assigned'
    CHECK (assignment_status IN ('assigned', 'confirmed', 'cancelled')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_shift_employee UNIQUE (shift_id, employee_profile_id)
);

-- 6. Staff Attendance
CREATE TABLE IF NOT EXISTS public.staff_attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  employee_profile_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  shift_id UUID REFERENCES public.staff_shifts(id) ON DELETE SET NULL,
  work_date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in_at TIMESTAMPTZ,
  check_out_at TIMESTAMPTZ,
  attendance_status TEXT NOT NULL DEFAULT 'present'
    CHECK (attendance_status IN ('present', 'late', 'absent', 'half_day', 'on_leave', 'incomplete')),
  correction_reason TEXT,
  corrected_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  corrected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_attendance_org_date
  ON public.staff_attendance(organisation_id, work_date DESC);
CREATE INDEX IF NOT EXISTS idx_staff_attendance_emp_date
  ON public.staff_attendance(employee_profile_id, work_date DESC);

CREATE TRIGGER set_staff_attendance_updated_at
  BEFORE UPDATE ON public.staff_attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 7. Staff Leave Requests
CREATE TABLE IF NOT EXISTS public.staff_leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  employee_profile_id UUID NOT NULL REFERENCES public.employee_profiles(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('casual', 'sick', 'earned', 'unpaid', 'other')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 3),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_leave_date_range CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_staff_leave_org_status
  ON public.staff_leave_requests(organisation_id, status, start_date DESC);

-- 8. Staff Activity Logs
CREATE TABLE IF NOT EXISTS public.staff_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  employee_profile_id UUID REFERENCES public.employee_profiles(id) ON DELETE SET NULL,
  actor_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_staff_activity_org_created
  ON public.staff_activity_logs(organisation_id, created_at DESC);

-- 9. Strict RLS Policies
ALTER TABLE public.custom_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_outlet_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_shift_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_activity_logs ENABLE ROW LEVEL SECURITY;

-- custom_roles
CREATE POLICY "custom_roles_select" ON public.custom_roles FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "custom_roles_mutate" ON public.custom_roles FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- employee_profiles
CREATE POLICY "employee_profiles_select" ON public.employee_profiles FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.is_org_member(organisation_id)
    OR profile_id = auth.uid()
  );

CREATE POLICY "employee_profiles_mutate" ON public.employee_profiles FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- employee_outlet_assignments
CREATE POLICY "employee_outlet_assignments_select" ON public.employee_outlet_assignments FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "employee_outlet_assignments_mutate" ON public.employee_outlet_assignments FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- staff_invitations (managers/owners only)
CREATE POLICY "staff_invitations_select" ON public.staff_invitations FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

CREATE POLICY "staff_invitations_mutate" ON public.staff_invitations FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- staff_shifts
CREATE POLICY "staff_shifts_select" ON public.staff_shifts FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "staff_shifts_mutate" ON public.staff_shifts FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- staff_shift_assignments
CREATE POLICY "staff_shift_assignments_select" ON public.staff_shift_assignments FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.staff_shifts s
      WHERE s.id = shift_id AND public.is_org_member(s.organisation_id)
    )
  );

CREATE POLICY "staff_shift_assignments_mutate" ON public.staff_shift_assignments FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.staff_shifts s
      WHERE s.id = shift_id
        AND public.has_org_role(s.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.staff_shifts s
      WHERE s.id = shift_id
        AND public.has_org_role(s.organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    )
  );

-- staff_attendance (employees see own; managers see/correct org)
CREATE POLICY "staff_attendance_select" ON public.staff_attendance FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR EXISTS (
      SELECT 1 FROM public.employee_profiles ep
      WHERE ep.id = employee_profile_id AND ep.profile_id = auth.uid()
    )
  );

CREATE POLICY "staff_attendance_mutate_managers" ON public.staff_attendance FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- staff_leave_requests
CREATE POLICY "staff_leave_requests_select" ON public.staff_leave_requests FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR EXISTS (
      SELECT 1 FROM public.employee_profiles ep
      WHERE ep.id = employee_profile_id AND ep.profile_id = auth.uid()
    )
  );

CREATE POLICY "staff_leave_requests_insert_self" ON public.staff_leave_requests FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.employee_profiles ep
      WHERE ep.id = employee_profile_id
        AND ep.profile_id = auth.uid()
        AND ep.employment_status = 'active'
    )
  );

CREATE POLICY "staff_leave_requests_update" ON public.staff_leave_requests FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR (
      status = 'pending'
      AND EXISTS (
        SELECT 1 FROM public.employee_profiles ep
        WHERE ep.id = employee_profile_id AND ep.profile_id = auth.uid()
      )
    )
  );

-- staff_activity_logs
CREATE POLICY "staff_activity_logs_select" ON public.staff_activity_logs FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
    OR EXISTS (
      SELECT 1 FROM public.employee_profiles ep
      WHERE ep.id = employee_profile_id AND ep.profile_id = auth.uid()
    )
  );

CREATE POLICY "staff_activity_logs_insert" ON public.staff_activity_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR public.is_org_member(organisation_id));

-- 10. Server-Side RPCs
CREATE OR REPLACE FUNCTION public.accept_staff_invitation(p_raw_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_user_email TEXT;
  v_hash TEXT;
  v_inv RECORD;
  v_membership_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Please sign in first to accept this staff invitation.';
  END IF;

  SELECT email INTO v_user_email FROM public.profiles WHERE id = v_user_id;
  v_hash := encode(digest(trim(p_raw_token), 'sha256'), 'hex');

  SELECT * INTO v_inv
  FROM public.staff_invitations
  WHERE token_hash = v_hash
    AND status = 'pending'
    AND revoked_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found or already used.';
  END IF;

  IF v_inv.expires_at < NOW() THEN
    UPDATE public.staff_invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'This invitation has expired. Ask your manager to send a new one.';
  END IF;

  IF lower(COALESCE(v_user_email, '')) <> lower(v_inv.email) THEN
    RAISE EXCEPTION 'Signed-in account (%) does not match invited email (%).', v_user_email, v_inv.email;
  END IF;

  INSERT INTO public.memberships (user_id, organisation_id, role, status)
  VALUES (v_user_id, v_inv.organisation_id, v_inv.invited_role, 'active')
  ON CONFLICT (user_id, organisation_id) DO UPDATE
    SET role = v_inv.invited_role, status = 'active'
  RETURNING id INTO v_membership_id;

  UPDATE public.employee_profiles
  SET profile_id = v_user_id,
      membership_id = v_membership_id,
      employment_status = 'active'
  WHERE id = v_inv.employee_profile_id;

  UPDATE public.staff_invitations
  SET status = 'accepted', accepted_at = NOW()
  WHERE id = v_inv.id;

  INSERT INTO public.staff_activity_logs (organisation_id, employee_profile_id, actor_profile_id, activity_type, metadata)
  VALUES (v_inv.organisation_id, v_inv.employee_profile_id, v_user_id, 'invitation_accepted', jsonb_build_object('role', v_inv.invited_role));

  INSERT INTO public.notifications (user_id, event_type, title, message, action_url)
  VALUES (
    v_inv.invited_by,
    'invitation_accepted',
    'Staff Invitation Accepted',
    v_user_email || ' has joined your organisation.',
    '/dashboard/staff/' || v_inv.employee_profile_id
  );

  RETURN jsonb_build_object('organisation_id', v_inv.organisation_id, 'employee_profile_id', v_inv.employee_profile_id);
END;
$$;

REVOKE ALL ON FUNCTION public.accept_staff_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_staff_invitation(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.staff_check_in(p_outlet_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_emp RECORD;
  v_shift RECORD;
  v_status TEXT := 'present';
  v_att_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT ep.* INTO v_emp
  FROM public.employee_profiles ep
  INNER JOIN public.employee_outlet_assignments eoa ON eoa.employee_profile_id = ep.id
  WHERE ep.profile_id = v_user_id
    AND ep.employment_status = 'active'
    AND eoa.outlet_id = p_outlet_id
    AND eoa.status = 'active'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'You are not actively assigned to this outlet';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.staff_attendance
    WHERE employee_profile_id = v_emp.id
      AND check_in_at IS NOT NULL
      AND check_out_at IS NULL
  ) THEN
    RAISE EXCEPTION 'You already have an active check-in. Please check out first.';
  END IF;

  SELECT s.* INTO v_shift
  FROM public.staff_shifts s
  INNER JOIN public.staff_shift_assignments ssa ON ssa.shift_id = s.id
  WHERE ssa.employee_profile_id = v_emp.id
    AND s.outlet_id = p_outlet_id
    AND s.status = 'scheduled'
    AND s.start_at BETWEEN NOW() - INTERVAL '4 hours' AND NOW() + INTERVAL '2 hours'
  ORDER BY s.start_at ASC
  LIMIT 1;

  IF FOUND AND NOW() > v_shift.start_at + INTERVAL '15 minutes' THEN
    v_status := 'late';
  END IF;

  INSERT INTO public.staff_attendance (
    organisation_id, outlet_id, employee_profile_id, shift_id, work_date, check_in_at, attendance_status
  )
  VALUES (
    v_emp.organisation_id, p_outlet_id, v_emp.id, v_shift.id, CURRENT_DATE, NOW(), v_status
  )
  RETURNING id INTO v_att_id;

  RETURN jsonb_build_object('id', v_att_id, 'attendance_status', v_status, 'check_in_at', NOW());
END;
$$;

REVOKE ALL ON FUNCTION public.staff_check_in(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_check_in(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.staff_check_out()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_att RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT sa.* INTO v_att
  FROM public.staff_attendance sa
  INNER JOIN public.employee_profiles ep ON ep.id = sa.employee_profile_id
  WHERE ep.profile_id = v_user_id
    AND sa.check_in_at IS NOT NULL
    AND sa.check_out_at IS NULL
  ORDER BY sa.check_in_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active check-in found to check out from.';
  END IF;

  UPDATE public.staff_attendance
  SET check_out_at = NOW()
  WHERE id = v_att.id;

  RETURN jsonb_build_object('id', v_att.id, 'check_out_at', NOW());
END;
$$;

REVOKE ALL ON FUNCTION public.staff_check_out() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_check_out() TO authenticated;

CREATE OR REPLACE FUNCTION public.review_staff_leave(
  p_leave_id UUID,
  p_decision TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_leave RECORD;
  v_emp RECORD;
  v_clean_reason TEXT := NULLIF(trim(COALESCE(p_rejection_reason, '')), '');
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid leave decision';
  END IF;

  SELECT * INTO v_leave FROM public.staff_leave_requests WHERE id = p_leave_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Leave request not found';
  END IF;

  IF v_leave.status <> 'pending' THEN
    RAISE EXCEPTION 'Leave request has already been processed';
  END IF;

  IF NOT (public.is_platform_admin() OR public.has_org_role(
    v_leave.organisation_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]
  )) THEN
    RAISE EXCEPTION 'Only managers or owners can review leave requests';
  END IF;

  SELECT * INTO v_emp FROM public.employee_profiles WHERE id = v_leave.employee_profile_id;
  IF v_emp.profile_id = v_actor THEN
    RAISE EXCEPTION 'You cannot approve or reject your own leave request';
  END IF;

  IF p_decision = 'rejected' AND v_clean_reason IS NULL THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  IF p_decision = 'approved' THEN
    IF EXISTS (
      SELECT 1 FROM public.staff_leave_requests
      WHERE employee_profile_id = v_leave.employee_profile_id
        AND id <> v_leave.id
        AND status = 'approved'
        AND daterange(start_date, end_date, '[]') && daterange(v_leave.start_date, v_leave.end_date, '[]')
    ) THEN
      RAISE EXCEPTION 'Overlapping approved leave already exists for these dates';
    END IF;
  END IF;

  UPDATE public.staff_leave_requests
  SET status = p_decision,
      reviewed_by = v_actor,
      reviewed_at = NOW(),
      rejection_reason = CASE WHEN p_decision = 'rejected' THEN v_clean_reason ELSE NULL END
  WHERE id = v_leave.id;

  INSERT INTO public.staff_activity_logs (organisation_id, employee_profile_id, actor_profile_id, activity_type, metadata)
  VALUES (v_leave.organisation_id, v_leave.employee_profile_id, v_actor, 'leave_' || p_decision, jsonb_build_object('leave_id', v_leave.id));

  IF v_emp.profile_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, event_type, title, message, action_url)
    VALUES (
      v_emp.profile_id,
      'leave_' || p_decision,
      'Leave Request ' || initcap(p_decision),
      'Your ' || v_leave.leave_type || ' leave (' || v_leave.start_date || ' to ' || v_leave.end_date || ') was ' || p_decision || '.',
      '/staff/leave'
    );
  END IF;

  RETURN jsonb_build_object('id', v_leave.id, 'status', p_decision);
END;
$$;

REVOKE ALL ON FUNCTION public.review_staff_leave(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_staff_leave(UUID, TEXT, TEXT) TO authenticated;
