-- ============================================================================
-- WEBLYFY — PART 04: Simple Owner Dashboard & Business Operations
-- ============================================================================

-- 1. Add internal_notes (owner-only) to orders & pause_reopen_at to business_page_settings
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS internal_notes TEXT;

ALTER TABLE public.business_page_settings
  ADD COLUMN IF NOT EXISTS pause_reopen_at TIMESTAMPTZ;

-- 2. Extend lite_bookings status constraint to include 'arrived'
ALTER TABLE public.lite_bookings
  DROP CONSTRAINT IF EXISTS lite_bookings_status_check;

ALTER TABLE public.lite_bookings
  ADD CONSTRAINT lite_bookings_status_check
    CHECK (status IN ('pending', 'confirmed', 'arrived', 'rejected', 'in_progress', 'completed', 'cancelled', 'no_show'));

-- 3. Update transition_lite_order_status to enforce reason on reject/cancel
CREATE OR REPLACE FUNCTION public.transition_lite_order_status(
  p_order_id UUID,
  p_target_status TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_order RECORD;
  v_curr TEXT;
  v_enum_status public.order_status;
  v_clean_notes TEXT := NULLIF(trim(COALESCE(p_notes, '')), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF NOT (public.is_org_member(v_order.organisation_id) OR public.is_platform_admin()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  v_curr := COALESCE(v_order.lite_status, 'new');

  IF v_curr IN ('completed', 'rejected', 'cancelled') THEN
    RAISE EXCEPTION 'Order is already finalized (%)', v_curr;
  END IF;

  IF p_target_status IN ('rejected', 'cancelled') AND v_clean_notes IS NULL THEN
    RAISE EXCEPTION 'A reason is required to % an order', p_target_status;
  END IF;

  IF NOT (
    (v_curr = 'new' AND p_target_status IN ('accepted', 'rejected', 'cancelled')) OR
    (v_curr = 'accepted' AND p_target_status IN ('preparing', 'ready', 'cancelled')) OR
    (v_curr = 'preparing' AND p_target_status IN ('ready', 'cancelled')) OR
    (v_curr = 'ready' AND p_target_status IN ('out_for_delivery', 'completed', 'cancelled')) OR
    (v_curr = 'out_for_delivery' AND p_target_status IN ('completed', 'cancelled'))
  ) THEN
    RAISE EXCEPTION 'Invalid status transition from % to %', v_curr, p_target_status;
  END IF;

  v_enum_status := CASE p_target_status
    WHEN 'new' THEN 'received'::public.order_status
    WHEN 'accepted' THEN 'confirmed'::public.order_status
    WHEN 'preparing' THEN 'preparing'::public.order_status
    WHEN 'ready' THEN 'ready'::public.order_status
    WHEN 'out_for_delivery' THEN 'served'::public.order_status
    WHEN 'completed' THEN 'completed'::public.order_status
    WHEN 'rejected' THEN 'cancelled'::public.order_status
    WHEN 'cancelled' THEN 'cancelled'::public.order_status
  END;

  UPDATE public.orders
  SET lite_status = p_target_status,
      status = v_enum_status,
      updated_at = NOW()
  WHERE id = v_order.id;

  INSERT INTO public.order_status_history (
    order_id, outlet_id, organisation_id, from_status, to_status, lite_status, actor_id, notes
  )
  VALUES (
    v_order.id, v_order.outlet_id, v_order.organisation_id, v_order.status, v_enum_status, p_target_status, v_user_id, v_clean_notes
  );

  RETURN jsonb_build_object('success', true, 'status', p_target_status);
END;
$$;

-- 4. Update transition_lite_booking_status to support 'arrived' & reason validation
CREATE OR REPLACE FUNCTION public.transition_lite_booking_status(
  p_booking_id UUID,
  p_target_status TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_bk RECORD;
  v_clean_notes TEXT := NULLIF(trim(COALESCE(p_notes, '')), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_bk
  FROM public.lite_bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF NOT (public.is_org_member(v_bk.organisation_id) OR public.is_platform_admin()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_bk.status IN ('completed', 'rejected', 'cancelled', 'no_show') THEN
    RAISE EXCEPTION 'Booking is already finalized (%)', v_bk.status;
  END IF;

  IF p_target_status IN ('rejected', 'cancelled') AND v_clean_notes IS NULL THEN
    RAISE EXCEPTION 'A reason is required to % a booking', p_target_status;
  END IF;

  IF p_target_status NOT IN ('confirmed', 'arrived', 'rejected', 'in_progress', 'completed', 'cancelled', 'no_show') THEN
    RAISE EXCEPTION 'Invalid booking status';
  END IF;

  UPDATE public.lite_bookings
  SET status = p_target_status,
      cancellation_reason = CASE WHEN p_target_status = 'cancelled' THEN v_clean_notes ELSE cancellation_reason END,
      cancelled_at = CASE WHEN p_target_status = 'cancelled' THEN NOW() ELSE cancelled_at END,
      updated_at = NOW()
  WHERE id = v_bk.id;

  INSERT INTO public.booking_status_history (booking_id, organisation_id, from_status, to_status, changed_by, notes)
  VALUES (v_bk.id, v_bk.organisation_id, v_bk.status, p_target_status, v_user_id, v_clean_notes);

  RETURN jsonb_build_object('success', true, 'status', p_target_status);
END;
$$;

-- 5. Concurrency-safe Booking Reschedule RPC
CREATE OR REPLACE FUNCTION public.reschedule_lite_booking(
  p_booking_id UUID,
  p_new_date DATE,
  p_new_slot_start TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_bk RECORD;
  v_org RECORD;
  v_rules RECORD;
  v_slots_res JSONB;
  v_slot_end TEXT;
  v_max_cap INTEGER;
  v_booked_count INTEGER;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_bk
  FROM public.lite_bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF NOT (public.is_org_member(v_bk.organisation_id) OR public.is_platform_admin()) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF v_bk.status NOT IN ('pending', 'confirmed', 'arrived') THEN
    RAISE EXCEPTION 'Cannot reschedule a booking in status %', v_bk.status;
  END IF;

  SELECT * INTO v_org FROM public.organisations WHERE id = v_bk.organisation_id LIMIT 1;
  SELECT * INTO v_rules FROM public.booking_availability_rules WHERE organisation_id = v_bk.organisation_id LIMIT 1;

  PERFORM pg_advisory_xact_lock(hashtext(v_bk.organisation_id::text || ':' || p_new_date::text || ':' || p_new_slot_start));

  v_slots_res := public.get_lite_available_slots(v_org.slug, p_new_date, v_bk.service_item_id);
  IF NOT COALESCE((v_slots_res->>'available')::BOOLEAN, false) THEN
    RAISE EXCEPTION '%', COALESCE(v_slots_res->>'reason', 'Selected date is unavailable');
  END IF;

  SELECT s->>'end_time' INTO v_slot_end
  FROM jsonb_array_elements(v_slots_res->'slots') AS s
  WHERE s->>'start_time' = p_new_slot_start
  LIMIT 1;

  IF v_slot_end IS NULL THEN
    RAISE EXCEPTION 'Selected time slot is unavailable';
  END IF;

  v_max_cap := COALESCE(v_rules.max_bookings_per_slot, 1);
  SELECT COUNT(*) INTO v_booked_count
  FROM public.lite_bookings
  WHERE organisation_id = v_bk.organisation_id
    AND booking_date = p_new_date
    AND slot_start_time = p_new_slot_start
    AND status IN ('pending', 'confirmed', 'arrived', 'in_progress')
    AND id <> v_bk.id;

  IF v_booked_count >= v_max_cap THEN
    RAISE EXCEPTION 'Selected slot is already at capacity';
  END IF;

  UPDATE public.lite_bookings
  SET booking_date = p_new_date,
      slot_start_time = p_new_slot_start,
      slot_end_time = v_slot_end,
      updated_at = NOW()
  WHERE id = v_bk.id;

  INSERT INTO public.booking_status_history (booking_id, organisation_id, from_status, to_status, changed_by, notes)
  VALUES (
    v_bk.id, v_bk.organisation_id, v_bk.status, v_bk.status, v_user_id,
    COALESCE(NULLIF(trim(COALESCE(p_notes, '')), ''), 'Rescheduled to ' || p_new_date::text || ' at ' || p_new_slot_start)
  );

  RETURN jsonb_build_object('success', true, 'booking_date', p_new_date, 'slot_start_time', p_new_slot_start);
END;
$$;

REVOKE ALL ON FUNCTION public.reschedule_lite_booking(UUID, DATE, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reschedule_lite_booking(UUID, DATE, TEXT, TEXT) TO authenticated;
