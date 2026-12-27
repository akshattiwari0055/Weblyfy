-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 10: LIVE FLOOR & WAITER MANAGEMENT SYSTEM
-- Migration: 20261227000010_live_floor_waiter_management.sql
-- ============================================================================

-- 1. Extend service_request_status enum with full waiter workflow states
ALTER TYPE public.service_request_status ADD VALUE IF NOT EXISTS 'in_progress';
ALTER TYPE public.service_request_status ADD VALUE IF NOT EXISTS 'completed';
ALTER TYPE public.service_request_status ADD VALUE IF NOT EXISTS 'dismissed';

-- 2. Extend service_requests with assignment, priority & lifecycle timestamps
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS assigned_waiter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('normal', 'high', 'urgent')),
  ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS in_progress_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dismissed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS dismiss_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_service_requests_assigned_waiter
  ON public.service_requests(assigned_waiter_id, status);

-- 3. Waiter Assignments (Active & Historical)
CREATE TABLE IF NOT EXISTS public.waiter_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  waiter_profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_active_waiter_per_table
  ON public.waiter_assignments(table_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_waiter_assignments_outlet_active
  ON public.waiter_assignments(outlet_id, waiter_profile_id, status);

-- 4. Service Request Audit History
CREATE TABLE IF NOT EXISTS public.service_request_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  actor_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_status public.service_request_status,
  new_status public.service_request_status NOT NULL,
  action_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_request_history_req
  ON public.service_request_history(request_id, created_at DESC);

-- 5. Floor Activity Logs
CREATE TABLE IF NOT EXISTS public.floor_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID REFERENCES public.restaurant_tables(id) ON DELETE SET NULL,
  actor_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_floor_activity_logs_outlet
  ON public.floor_activity_logs(outlet_id, created_at DESC);

-- 6. Internal Table Service Notes
CREATE TABLE IF NOT EXISTS public.table_service_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  author_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note TEXT NOT NULL CHECK (char_length(trim(note)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_table_service_notes_table
  ON public.table_service_notes(table_id, created_at DESC);

-- 7. Strict RLS Policies
ALTER TABLE public.waiter_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_request_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floor_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_service_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "waiter_assignments_select" ON public.waiter_assignments FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "waiter_assignments_mutate" ON public.waiter_assignments FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

CREATE POLICY "service_request_history_select" ON public.service_request_history FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "service_request_history_insert" ON public.service_request_history FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "floor_activity_logs_select" ON public.floor_activity_logs FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "floor_activity_logs_insert" ON public.floor_activity_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "table_service_notes_select" ON public.table_service_notes FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','waiter']::public.organisation_role[])
  );

CREATE POLICY "table_service_notes_insert" ON public.table_service_notes FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','waiter']::public.organisation_role[])
  );

-- 8. Atomic Service Request Claim & Transition RPC (prevents race conditions)
CREATE OR REPLACE FUNCTION public.claim_or_transition_service_request(
  p_request_id UUID,
  p_target_status TEXT,
  p_assign_waiter_id UUID DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req RECORD;
  v_actor UUID := auth.uid();
  v_is_manager BOOLEAN := false;
  v_is_staff BOOLEAN := false;
  v_next_assignee UUID;
  v_clean_note TEXT := NULLIF(trim(COALESCE(p_note, '')), '');
  v_target public.service_request_status;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_target_status NOT IN ('acknowledged', 'in_progress', 'completed', 'resolved', 'dismissed', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid target request status';
  END IF;
  v_target := p_target_status::public.service_request_status;

  SELECT * INTO v_req
  FROM public.service_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service request not found';
  END IF;

  v_is_manager := public.is_platform_admin() OR public.has_outlet_role(
    v_req.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]
  );

  v_is_staff := v_is_manager OR public.has_outlet_role(
    v_req.outlet_id,
    ARRAY['waiter']::public.organisation_role[]
  );

  IF NOT v_is_staff THEN
    RAISE EXCEPTION 'You do not have permission to manage service requests for this outlet';
  END IF;

  -- Prevent two waiters claiming the same request concurrently
  IF v_req.assigned_waiter_id IS NOT NULL AND v_req.assigned_waiter_id <> v_actor AND NOT v_is_manager THEN
    RAISE EXCEPTION 'This request has already been claimed by another staff member';
  END IF;

  IF p_assign_waiter_id IS NOT NULL AND p_assign_waiter_id <> v_actor AND NOT v_is_manager THEN
    RAISE EXCEPTION 'Only managers can assign requests to other staff members';
  END IF;

  IF v_target IN ('dismissed', 'cancelled') AND v_clean_note IS NULL THEN
    RAISE EXCEPTION 'A reason is required to dismiss a service request';
  END IF;

  v_next_assignee := COALESCE(p_assign_waiter_id, v_req.assigned_waiter_id, v_actor);

  UPDATE public.service_requests
  SET
    status = v_target,
    assigned_waiter_id = v_next_assignee,
    acknowledged_at = CASE WHEN v_target = 'acknowledged' THEN COALESCE(acknowledged_at, NOW()) ELSE acknowledged_at END,
    in_progress_at = CASE WHEN v_target = 'in_progress' THEN COALESCE(in_progress_at, NOW()) ELSE in_progress_at END,
    completed_at = CASE WHEN v_target IN ('completed', 'resolved') THEN COALESCE(completed_at, NOW()) ELSE completed_at END,
    dismissed_at = CASE WHEN v_target IN ('dismissed', 'cancelled') THEN COALESCE(dismissed_at, NOW()) ELSE dismissed_at END,
    dismiss_reason = CASE WHEN v_target IN ('dismissed', 'cancelled') THEN v_clean_note ELSE dismiss_reason END
  WHERE id = v_req.id;

  INSERT INTO public.service_request_history (
    request_id, outlet_id, actor_profile_id, previous_status, new_status, action_note
  )
  VALUES (
    v_req.id, v_req.outlet_id, v_actor, v_req.status, v_target, v_clean_note
  );

  INSERT INTO public.floor_activity_logs (
    organisation_id, outlet_id, table_id, actor_profile_id, activity_type, metadata
  )
  VALUES (
    v_req.organisation_id,
    v_req.outlet_id,
    v_req.table_id,
    v_actor,
    'service_request_' || v_target::text,
    jsonb_build_object('request_id', v_req.id, 'request_type', v_req.request_type, 'assigned_waiter_id', v_next_assignee)
  );

  RETURN jsonb_build_object('id', v_req.id, 'status', v_target, 'assigned_waiter_id', v_next_assignee);
END;
$$;

REVOKE ALL ON FUNCTION public.claim_or_transition_service_request(UUID, TEXT, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_or_transition_service_request(UUID, TEXT, UUID, TEXT) TO authenticated;

-- 9. Atomic Waiter Table Assignment RPC
CREATE OR REPLACE FUNCTION public.assign_waiter_to_table(
  p_table_id UUID,
  p_waiter_profile_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_table RECORD;
  v_actor UUID := auth.uid();
  v_is_manager BOOLEAN := false;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_table FROM public.restaurant_tables WHERE id = p_table_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Table not found';
  END IF;

  v_is_manager := public.is_platform_admin() OR public.has_outlet_role(
    v_table.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]
  );

  IF NOT v_is_manager THEN
    RAISE EXCEPTION 'Only managers or owners can assign waiters to tables';
  END IF;

  IF p_waiter_profile_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.memberships m
      WHERE m.organisation_id = v_table.organisation_id
        AND m.user_id = p_waiter_profile_id
        AND m.status = 'active'
    ) THEN
      RAISE EXCEPTION 'Selected user is not an active member of this organisation';
    END IF;
  END IF;

  UPDATE public.waiter_assignments
  SET status = 'ended', ended_at = NOW()
  WHERE table_id = p_table_id AND status = 'active';

  IF p_waiter_profile_id IS NOT NULL THEN
    INSERT INTO public.waiter_assignments (
      organisation_id, outlet_id, table_id, waiter_profile_id, assigned_by, status
    )
    VALUES (
      v_table.organisation_id, v_table.outlet_id, p_table_id, p_waiter_profile_id, v_actor, 'active'
    );
  END IF;

  INSERT INTO public.floor_activity_logs (
    organisation_id, outlet_id, table_id, actor_profile_id, activity_type, metadata
  )
  VALUES (
    v_table.organisation_id,
    v_table.outlet_id,
    p_table_id,
    v_actor,
    CASE WHEN p_waiter_profile_id IS NULL THEN 'waiter_unassigned' ELSE 'waiter_assigned' END,
    jsonb_build_object('waiter_profile_id', p_waiter_profile_id)
  );

  RETURN jsonb_build_object('table_id', p_table_id, 'waiter_profile_id', p_waiter_profile_id);
END;
$$;

REVOKE ALL ON FUNCTION public.assign_waiter_to_table(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.assign_waiter_to_table(UUID, UUID) TO authenticated;

-- 10. Mark Order Served by Waiter (respects central order lifecycle)
CREATE OR REPLACE FUNCTION public.mark_order_served_by_waiter(
  p_order_id UUID,
  p_allow_override BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_actor UUID := auth.uid();
  v_is_manager BOOLEAN := false;
  v_is_staff BOOLEAN := false;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  v_is_manager := public.is_platform_admin() OR public.has_outlet_role(
    v_order.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]
  );
  v_is_staff := v_is_manager OR public.has_outlet_role(
    v_order.outlet_id,
    ARRAY['waiter']::public.organisation_role[]
  );

  IF NOT v_is_staff THEN
    RAISE EXCEPTION 'You do not have permission to serve orders for this outlet';
  END IF;

  IF v_order.status = 'served' THEN
    RETURN jsonb_build_object('order_id', v_order.id, 'status', 'served', 'unchanged', true);
  END IF;

  IF v_order.status <> 'ready' THEN
    IF NOT (p_allow_override AND v_is_manager AND v_order.status = 'preparing') THEN
      RAISE EXCEPTION 'Order #% is currently "%". Only ready orders can be marked served.', v_order.order_number, v_order.status;
    END IF;
  END IF;

  UPDATE public.orders
  SET status = 'served', served_at = COALESCE(served_at, NOW())
  WHERE id = v_order.id;

  INSERT INTO public.order_status_history (order_id, outlet_id, from_status, to_status, actor_id, notes)
  VALUES (v_order.id, v_order.outlet_id, v_order.status, 'served', v_actor, CASE WHEN p_allow_override THEN 'Manager served override' ELSE 'Served by floor staff' END);

  INSERT INTO public.floor_activity_logs (
    organisation_id, outlet_id, table_id, actor_profile_id, activity_type, metadata
  )
  VALUES (
    v_order.organisation_id,
    v_order.outlet_id,
    v_order.table_id,
    v_actor,
    'order_served',
    jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number)
  );

  RETURN jsonb_build_object('order_id', v_order.id, 'status', 'served', 'unchanged', false);
END;
$$;

REVOKE ALL ON FUNCTION public.mark_order_served_by_waiter(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_order_served_by_waiter(UUID, BOOLEAN) TO authenticated;

-- 11. Table Lifecycle Transition RPC (prevents resetting to available with open session)
CREATE OR REPLACE FUNCTION public.transition_table_lifecycle(
  p_table_id UUID,
  p_target_status public.table_operational_status
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_table RECORD;
  v_actor UUID := auth.uid();
  v_is_staff BOOLEAN := false;
  v_has_open_session BOOLEAN := false;
  v_has_open_orders BOOLEAN := false;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_table FROM public.restaurant_tables WHERE id = p_table_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Table not found';
  END IF;

  v_is_staff := public.is_platform_admin() OR public.has_outlet_role(
    v_table.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager','waiter']::public.organisation_role[]
  );

  IF NOT v_is_staff THEN
    RAISE EXCEPTION 'You do not have permission to update table status';
  END IF;

  IF p_target_status = 'available' THEN
    SELECT EXISTS(
      SELECT 1 FROM public.table_sessions WHERE table_id = p_table_id AND status = 'active'
    ) INTO v_has_open_session;

    SELECT EXISTS(
      SELECT 1 FROM public.orders
      WHERE table_id = p_table_id AND status IN ('received', 'confirmed', 'preparing', 'ready')
    ) INTO v_has_open_orders;

    IF v_has_open_session OR v_has_open_orders THEN
      RAISE EXCEPTION 'Cannot mark table available while an active session or open kitchen order remains. Close billing in POS first.';
    END IF;
  END IF;

  UPDATE public.restaurant_tables
  SET status = p_target_status, version = version + 1
  WHERE id = p_table_id;

  INSERT INTO public.table_status_history (table_id, outlet_id, previous_status, new_status, changed_by, notes)
  VALUES (p_table_id, v_table.outlet_id, v_table.status, p_target_status, v_actor, 'Floor lifecycle update');

  INSERT INTO public.floor_activity_logs (
    organisation_id, outlet_id, table_id, actor_profile_id, activity_type, metadata
  )
  VALUES (
    v_table.organisation_id,
    v_table.outlet_id,
    p_table_id,
    v_actor,
    'table_status_changed',
    jsonb_build_object('from', v_table.status, 'to', p_target_status)
  );

  RETURN jsonb_build_object('table_id', p_table_id, 'status', p_target_status);
END;
$$;

REVOKE ALL ON FUNCTION public.transition_table_lifecycle(UUID, public.table_operational_status) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_table_lifecycle(UUID, public.table_operational_status) TO authenticated;

-- 12. Enable Supabase Realtime on Floor & Waiter Tables
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pg_publication.pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_tables;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.waiter_assignments;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.table_sessions;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.floor_activity_logs;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
