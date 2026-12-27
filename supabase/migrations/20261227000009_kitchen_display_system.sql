-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 09: LIVE KITCHEN DISPLAY SYSTEM (KDS)
-- Migration: 20261227000009_kitchen_display_system.sql
-- ============================================================================

-- 1. Extend orders table with kitchen operational timestamps & delay metadata
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS prep_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ready_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS served_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS is_delayed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS delay_reason TEXT,
  ADD COLUMN IF NOT EXISTS target_prep_minutes INTEGER NOT NULL DEFAULT 15;

-- 2. Kitchen Stations & Item Routing
CREATE TABLE IF NOT EXISTS public.kitchen_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  station_type TEXT NOT NULL DEFAULT 'custom'
    CHECK (station_type IN ('main_kitchen', 'grill', 'bakery', 'beverage', 'dessert', 'custom')),
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_kitchen_station_outlet_name UNIQUE (outlet_id, name)
);

CREATE INDEX IF NOT EXISTS idx_kitchen_stations_outlet
  ON public.kitchen_stations(outlet_id, display_order);

CREATE TRIGGER set_kitchen_stations_updated_at
  BEFORE UPDATE ON public.kitchen_stations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.kitchen_station_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  station_id UUID NOT NULL REFERENCES public.kitchen_stations(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_kitchen_station_item_outlet UNIQUE (outlet_id, menu_item_id)
);

CREATE INDEX IF NOT EXISTS idx_kitchen_station_items_station
  ON public.kitchen_station_items(station_id);

-- 3. Item-level Kitchen Preparation Status
CREATE TABLE IF NOT EXISTS public.kitchen_item_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id UUID NOT NULL UNIQUE REFERENCES public.order_items(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  station_id UUID REFERENCES public.kitchen_stations(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'preparing', 'ready')),
  prepared_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ,
  ready_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_item_status_order
  ON public.kitchen_item_status(order_id);

CREATE TRIGGER set_kitchen_item_status_updated_at
  BEFORE UPDATE ON public.kitchen_item_status
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 4. Order Status Audit History
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  from_status public.order_status,
  to_status public.order_status NOT NULL,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order
  ON public.order_status_history(order_id, created_at DESC);

-- 5. Kitchen Preferences (Timers & Sound Alerts per Outlet)
CREATE TABLE IF NOT EXISTS public.kitchen_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL UNIQUE REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  default_prep_target_minutes INTEGER NOT NULL DEFAULT 15 CHECK (default_prep_target_minutes BETWEEN 1 AND 180),
  urgent_threshold_minutes INTEGER NOT NULL DEFAULT 20 CHECK (urgent_threshold_minutes BETWEEN 1 AND 240),
  sound_enabled BOOLEAN NOT NULL DEFAULT true,
  sound_volume INTEGER NOT NULL DEFAULT 80 CHECK (sound_volume BETWEEN 0 AND 100),
  play_ready_sound BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_kitchen_preferences_updated_at
  BEFORE UPDATE ON public.kitchen_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 6. Strict RLS Policies
ALTER TABLE public.kitchen_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_station_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_item_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kitchen_preferences ENABLE ROW LEVEL SECURITY;

-- kitchen_stations
CREATE POLICY "kitchen_stations_select" ON public.kitchen_stations FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[])
  );

CREATE POLICY "kitchen_stations_mutate" ON public.kitchen_stations FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- kitchen_station_items
CREATE POLICY "kitchen_station_items_select" ON public.kitchen_station_items FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[])
  );

CREATE POLICY "kitchen_station_items_mutate" ON public.kitchen_station_items FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- kitchen_item_status
CREATE POLICY "kitchen_item_status_select" ON public.kitchen_item_status FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[])
  );

CREATE POLICY "kitchen_item_status_mutate" ON public.kitchen_item_status FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[])
  );

-- order_status_history
CREATE POLICY "order_status_history_select" ON public.order_status_history FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.is_outlet_member(outlet_id)
  );

CREATE POLICY "order_status_history_insert" ON public.order_status_history FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR public.is_outlet_member(outlet_id)
  );

-- kitchen_preferences
CREATE POLICY "kitchen_preferences_select" ON public.kitchen_preferences FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[])
  );

CREATE POLICY "kitchen_preferences_mutate" ON public.kitchen_preferences FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

-- 7. Atomic Server-Side Order State Transition RPC
CREATE OR REPLACE FUNCTION public.transition_kitchen_order(
  p_order_id UUID,
  p_target_status public.order_status,
  p_notes TEXT DEFAULT NULL,
  p_allow_partial BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_actor UUID := auth.uid();
  v_allowed BOOLEAN := false;
  v_unready_count INTEGER := 0;
  v_clean_notes TEXT := NULLIF(trim(COALESCE(p_notes, '')), '');
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  v_allowed := public.is_platform_admin() OR public.has_outlet_role(
    v_order.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[]
  );

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'You do not have kitchen permission for this outlet';
  END IF;

  -- Validate allowed state machine transitions
  IF v_order.status = p_target_status THEN
    RETURN jsonb_build_object('order_id', v_order.id, 'status', v_order.status, 'unchanged', true);
  END IF;

  IF NOT (
    (v_order.status = 'received' AND p_target_status IN ('confirmed', 'cancelled'))
    OR (v_order.status = 'confirmed' AND p_target_status IN ('preparing', 'cancelled'))
    OR (v_order.status = 'preparing' AND p_target_status IN ('ready', 'cancelled'))
    OR (v_order.status = 'ready' AND p_target_status IN ('served', 'completed'))
  ) THEN
    RAISE EXCEPTION 'Invalid order transition from "%" to "%"', v_order.status, p_target_status;
  END IF;

  IF p_target_status = 'cancelled' AND v_clean_notes IS NULL THEN
    RAISE EXCEPTION 'A rejection or cancellation reason is required';
  END IF;

  -- Prevent marking order ready while items are unfinished unless explicit partial override
  IF p_target_status = 'ready' AND NOT p_allow_partial THEN
    SELECT COUNT(*)::INTEGER INTO v_unready_count
    FROM public.order_items oi
    LEFT JOIN public.kitchen_item_status kis ON kis.order_item_id = oi.id
    WHERE oi.order_id = v_order.id
      AND COALESCE(kis.status, 'pending') <> 'ready';

    IF v_unready_count > 0 THEN
      RAISE EXCEPTION '% item(s) are not marked ready yet. Complete all items or use partial ready.', v_unready_count;
    END IF;
  END IF;

  -- When starting preparation, initialize kitchen_item_status rows if missing
  IF p_target_status = 'preparing' THEN
    INSERT INTO public.kitchen_item_status (order_id, order_item_id, outlet_id, station_id, status, started_at)
    SELECT
      v_order.id,
      oi.id,
      v_order.outlet_id,
      ksi.station_id,
      'preparing',
      NOW()
    FROM public.order_items oi
    LEFT JOIN public.kitchen_station_items ksi
      ON ksi.menu_item_id = oi.menu_item_id AND ksi.outlet_id = v_order.outlet_id
    WHERE oi.order_id = v_order.id
    ON CONFLICT (order_item_id) DO UPDATE
      SET status = CASE WHEN kitchen_item_status.status = 'pending' THEN 'preparing' ELSE kitchen_item_status.status END,
          started_at = COALESCE(kitchen_item_status.started_at, NOW());
  END IF;

  UPDATE public.orders
  SET
    status = p_target_status,
    accepted_at = CASE WHEN p_target_status = 'confirmed' THEN COALESCE(accepted_at, NOW()) ELSE accepted_at END,
    prep_started_at = CASE WHEN p_target_status = 'preparing' THEN COALESCE(prep_started_at, NOW()) ELSE prep_started_at END,
    ready_at = CASE WHEN p_target_status = 'ready' THEN COALESCE(ready_at, NOW()) ELSE ready_at END,
    served_at = CASE WHEN p_target_status = 'served' THEN COALESCE(served_at, NOW()) ELSE served_at END,
    completed_at = CASE WHEN p_target_status = 'completed' THEN COALESCE(completed_at, NOW()) ELSE completed_at END,
    cancelled_at = CASE WHEN p_target_status = 'cancelled' THEN COALESCE(cancelled_at, NOW()) ELSE cancelled_at END,
    rejection_reason = CASE WHEN p_target_status = 'cancelled' THEN v_clean_notes ELSE rejection_reason END
  WHERE id = v_order.id;

  INSERT INTO public.order_status_history (order_id, outlet_id, from_status, to_status, actor_id, notes)
  VALUES (v_order.id, v_order.outlet_id, v_order.status, p_target_status, v_actor, v_clean_notes);

  RETURN jsonb_build_object('order_id', v_order.id, 'status', p_target_status, 'unchanged', false);
END;
$$;

REVOKE ALL ON FUNCTION public.transition_kitchen_order(UUID, public.order_status, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_kitchen_order(UUID, public.order_status, TEXT, BOOLEAN) TO authenticated;

-- 8. Item-Level Status Update RPC
CREATE OR REPLACE FUNCTION public.set_kitchen_item_status(
  p_order_item_id UUID,
  p_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_item RECORD;
  v_station_id UUID;
  v_allowed BOOLEAN := false;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_status NOT IN ('pending', 'preparing', 'ready') THEN
    RAISE EXCEPTION 'Invalid item status';
  END IF;

  SELECT oi.id, oi.order_id, oi.menu_item_id, o.outlet_id
  INTO v_item
  FROM public.order_items oi
  INNER JOIN public.orders o ON o.id = oi.order_id
  WHERE oi.id = p_order_item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order item not found';
  END IF;

  v_allowed := public.is_platform_admin() OR public.has_outlet_role(
    v_item.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager','kitchen_staff']::public.organisation_role[]
  );

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'You do not have kitchen permission for this outlet';
  END IF;

  SELECT station_id INTO v_station_id
  FROM public.kitchen_station_items
  WHERE outlet_id = v_item.outlet_id AND menu_item_id = v_item.menu_item_id
  LIMIT 1;

  INSERT INTO public.kitchen_item_status (
    order_id, order_item_id, outlet_id, station_id, status, prepared_by, started_at, ready_at
  )
  VALUES (
    v_item.order_id,
    v_item.id,
    v_item.outlet_id,
    v_station_id,
    p_status,
    v_actor,
    CASE WHEN p_status IN ('preparing', 'ready') THEN NOW() ELSE NULL END,
    CASE WHEN p_status = 'ready' THEN NOW() ELSE NULL END
  )
  ON CONFLICT (order_item_id) DO UPDATE
    SET
      status = p_status,
      prepared_by = v_actor,
      started_at = CASE WHEN p_status IN ('preparing', 'ready') THEN COALESCE(kitchen_item_status.started_at, NOW()) ELSE NULL END,
      ready_at = CASE WHEN p_status = 'ready' THEN NOW() ELSE NULL END;

  RETURN jsonb_build_object('order_item_id', v_item.id, 'status', p_status);
END;
$$;

REVOKE ALL ON FUNCTION public.set_kitchen_item_status(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_kitchen_item_status(UUID, TEXT) TO authenticated;

-- 9. Enable Supabase Realtime on orders and kitchen_item_status safely
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pg_publication.pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.kitchen_item_status;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
