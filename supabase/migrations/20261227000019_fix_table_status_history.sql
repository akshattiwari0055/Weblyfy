-- Fix: match table_status_history columns (table_id, changed_by, from_status, to_status, note)

CREATE OR REPLACE FUNCTION public.transition_table_lifecycle(
  p_table_id UUID,
  p_target_status public.table_operational_status
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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

  INSERT INTO public.table_status_history (table_id, changed_by, from_status, to_status, note)
  VALUES (p_table_id, v_actor, v_table.status, p_target_status, 'Floor lifecycle update');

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
