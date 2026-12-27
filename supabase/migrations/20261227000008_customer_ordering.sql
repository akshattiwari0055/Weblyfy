-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 08: CUSTOMER QR MENU, CART & ONLINE ORDERING
-- Migration: 20261227000008_customer_ordering.sql
-- ============================================================================

-- 1. Extend outlet_settings for configurable customer checkout fields
ALTER TABLE public.outlet_settings
  ADD COLUMN IF NOT EXISTS require_customer_name BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS require_customer_phone BOOLEAN NOT NULL DEFAULT false;

-- 2. Order & Service Request Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE public.order_status AS ENUM (
      'received',
      'confirmed',
      'preparing',
      'ready',
      'served',
      'completed',
      'cancelled'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'service_request_type') THEN
    CREATE TYPE public.service_request_type AS ENUM (
      'call_waiter',
      'request_water',
      'request_bill',
      'assistance'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'service_request_status') THEN
    CREATE TYPE public.service_request_status AS ENUM (
      'pending',
      'acknowledged',
      'resolved',
      'cancelled'
    );
  END IF;
END $$;

-- 3. Table Sessions & Customer Sessions
CREATE TABLE IF NOT EXISTS public.table_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  session_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_table_sessions_table_active
  ON public.table_sessions(table_id, status)
  WHERE status = 'active';

CREATE TABLE IF NOT EXISTS public.customer_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_session_id UUID NOT NULL REFERENCES public.table_sessions(id) ON DELETE CASCADE,
  client_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  customer_name TEXT,
  customer_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Orders, Order Items & Modifiers (immutable price snapshots)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  order_number TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE RESTRICT,
  table_session_id UUID REFERENCES public.table_sessions(id) ON DELETE SET NULL,
  customer_session_id UUID REFERENCES public.customer_sessions(id) ON DELETE SET NULL,
  customer_name TEXT,
  customer_phone TEXT,
  special_instructions TEXT,
  status public.order_status NOT NULL DEFAULT 'received',
  currency TEXT NOT NULL DEFAULT 'INR',
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (subtotal >= 0),
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  tax_label TEXT NOT NULL DEFAULT 'GST',
  tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (tax_percentage >= 0),
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (tax_amount >= 0),
  service_charge_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (service_charge_percentage >= 0),
  service_charge_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (service_charge_amount >= 0),
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_orders_outlet_idempotency UNIQUE (outlet_id, idempotency_key),
  CONSTRAINT uq_orders_outlet_number UNIQUE (outlet_id, order_number)
);

CREATE INDEX IF NOT EXISTS idx_orders_outlet_created ON public.orders(outlet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_table_status ON public.orders(table_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_token ON public.orders(order_token);

CREATE TRIGGER set_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE RESTRICT,
  variant_id UUID REFERENCES public.menu_item_variants(id) ON DELETE SET NULL,
  item_name_snapshot TEXT NOT NULL,
  variant_name_snapshot TEXT,
  unit_price_snapshot NUMERIC(10,2) NOT NULL CHECK (unit_price_snapshot >= 0),
  modifiers_unit_total NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (modifiers_unit_total >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 99),
  line_total NUMERIC(10,2) NOT NULL CHECK (line_total >= 0),
  special_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

CREATE TABLE IF NOT EXISTS public.order_item_modifiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  modifier_group_id UUID REFERENCES public.modifier_groups(id) ON DELETE SET NULL,
  modifier_option_id UUID REFERENCES public.modifier_options(id) ON DELETE SET NULL,
  group_name_snapshot TEXT NOT NULL,
  option_name_snapshot TEXT NOT NULL,
  price_snapshot NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (price_snapshot >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_item_modifiers_item_id ON public.order_item_modifiers(order_item_id);

-- 5. Customer Service Requests
CREATE TABLE IF NOT EXISTS public.service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  table_session_id UUID REFERENCES public.table_sessions(id) ON DELETE SET NULL,
  request_type public.service_request_type NOT NULL,
  status public.service_request_status NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_service_requests_outlet_status
  ON public.service_requests(outlet_id, status, created_at DESC);

CREATE TRIGGER set_service_requests_updated_at
  BEFORE UPDATE ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 6. Strict RLS (No direct anon table access; tenant-isolated for authenticated staff)
ALTER TABLE public.table_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_item_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "table_sessions_select" ON public.table_sessions FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "table_sessions_mutate" ON public.table_sessions FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id))
  WITH CHECK (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "customer_sessions_select" ON public.customer_sessions FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.table_sessions ts
      WHERE ts.id = table_session_id AND public.is_outlet_member(ts.outlet_id)
    )
  );

CREATE POLICY "orders_select" ON public.orders FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "orders_update" ON public.orders FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id))
  WITH CHECK (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "order_items_select" ON public.order_items FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND public.is_outlet_member(o.outlet_id)
    )
  );

CREATE POLICY "order_item_modifiers_select" ON public.order_item_modifiers FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.order_items oi
      INNER JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.id = order_item_id AND public.is_outlet_member(o.outlet_id)
    )
  );

CREATE POLICY "service_requests_select" ON public.service_requests FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "service_requests_update" ON public.service_requests FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id))
  WITH CHECK (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

-- 7. Helper: Check if outlet is open right now based on outlet_business_hours & timezone
CREATE OR REPLACE FUNCTION public.is_outlet_currently_open(p_outlet_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tz TEXT;
  v_local_ts TIMESTAMP;
  v_dow SMALLINT;
  v_time TEXT;
  v_date TEXT;
  v_closed_dates JSONB;
  v_hours RECORD;
  v_slot JSONB;
  v_has_hours BOOLEAN;
BEGIN
  SELECT COALESCE(os.timezone, ro.timezone, 'Asia/Kolkata'), COALESCE(os.special_closed_dates, '[]'::jsonb)
  INTO v_tz, v_closed_dates
  FROM public.restaurant_outlets ro
  LEFT JOIN public.outlet_settings os ON os.outlet_id = ro.id
  WHERE ro.id = p_outlet_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  v_local_ts := NOW() AT TIME ZONE v_tz;
  v_dow := EXTRACT(DOW FROM v_local_ts)::SMALLINT;
  v_time := to_char(v_local_ts, 'HH24:MI');
  v_date := to_char(v_local_ts, 'YYYY-MM-DD');

  IF v_closed_dates ? v_date THEN
    RETURN false;
  END IF;

  SELECT EXISTS(SELECT 1 FROM public.outlet_business_hours WHERE outlet_id = p_outlet_id)
  INTO v_has_hours;

  -- If owner hasn't configured granular hours yet, treat active outlet as open
  IF NOT v_has_hours THEN
    RETURN true;
  END IF;

  SELECT * INTO v_hours
  FROM public.outlet_business_hours
  WHERE outlet_id = p_outlet_id AND day_of_week = v_dow
  LIMIT 1;

  IF NOT FOUND OR NOT v_hours.is_open THEN
    RETURN false;
  END IF;

  FOR v_slot IN SELECT * FROM jsonb_array_elements(v_hours.slots)
  LOOP
    IF v_time >= (v_slot->>'open') AND v_time <= (v_slot->>'close') THEN
      RETURN true;
    END IF;
  END LOOP;

  RETURN false;
END;
$$;

-- 8. Public RPC: Fetch full published menu & outlet context by QR token (zero internal org/table IDs)
CREATE OR REPLACE FUNCTION public.get_public_menu_by_qr(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ctx RECORD;
  v_is_open BOOLEAN;
  v_menus JSONB;
  v_hours JSONB;
BEGIN
  SELECT
    qt.outlet_id,
    qt.table_id,
    o.name AS organisation_name,
    COALESCE(ro.logo_url, ob.logo_url, o.logo_url) AS logo_url,
    COALESCE(ro.cover_image_url, ob.cover_image_url) AS cover_image_url,
    COALESCE(ro.accent_color, ob.primary_color, '#E62E4D') AS accent_color,
    ro.name AS outlet_name,
    ro.city AS outlet_city,
    ro.address AS outlet_address,
    ro.phone AS outlet_phone,
    ro.opening_hours_summary,
    ds.name AS section_name,
    rt.table_number,
    rt.capacity,
    rt.status AS table_status,
    COALESCE(os.default_currency, 'INR') AS currency,
    COALESCE(os.timezone, ro.timezone, 'Asia/Kolkata') AS timezone,
    COALESCE(os.tax_label, 'GST') AS tax_label,
    COALESCE(os.tax_percentage, 5.00) AS tax_percentage,
    COALESCE(os.service_charge_enabled, false) AS service_charge_enabled,
    COALESCE(os.service_charge_percentage, 0.00) AS service_charge_percentage,
    COALESCE(os.require_customer_name, false) AS require_customer_name,
    COALESCE(os.require_customer_phone, false) AS require_customer_phone
  INTO v_ctx
  FROM public.table_qr_tokens qt
  INNER JOIN public.restaurant_tables rt ON rt.id = qt.table_id
  INNER JOIN public.dining_sections ds ON ds.id = rt.section_id
  INNER JOIN public.restaurant_outlets ro ON ro.id = qt.outlet_id
  INNER JOIN public.organisations o ON o.id = qt.organisation_id
  LEFT JOIN public.organisation_branding ob ON ob.organisation_id = o.id
  LEFT JOIN public.outlet_settings os ON os.outlet_id = ro.id
  WHERE qt.token = p_token
    AND qt.is_active = true
    AND rt.is_active = true
    AND ds.is_active = true
    AND ro.status = 'active'
    AND o.status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  v_is_open := public.is_outlet_currently_open(v_ctx.outlet_id);

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'day_of_week', obh.day_of_week,
        'is_open', obh.is_open,
        'slots', obh.slots
      ) ORDER BY obh.day_of_week
    ),
    '[]'::jsonb
  )
  INTO v_hours
  FROM public.outlet_business_hours obh
  WHERE obh.outlet_id = v_ctx.outlet_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'name', m.name,
        'description', m.description,
        'menu_type', m.menu_type,
        'categories', (
          SELECT COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'id', mc.id,
                'name', mc.name,
                'description', mc.description,
                'image_url', mc.image_url,
                'items', (
                  SELECT COALESCE(
                    jsonb_agg(
                      jsonb_build_object(
                        'id', mi.id,
                        'category_id', mi.category_id,
                        'name', mi.name,
                        'short_description', mi.short_description,
                        'detailed_description', mi.detailed_description,
                        'image_url', mi.image_url,
                        'tags', mi.tags,
                        'base_price', COALESCE(oio.price_override, mi.base_price),
                        'discounted_price', CASE
                          WHEN oio.price_override IS NOT NULL THEN NULL
                          ELSE mi.discounted_price
                        END,
                        'use_variant_pricing', mi.use_variant_pricing,
                        'is_orderable', (
                          mi.is_available = true
                          AND mi.availability_status = 'available'
                          AND COALESCE(oio.is_available, true) = true
                        ),
                        'availability_status', CASE
                          WHEN COALESCE(oio.is_available, true) = false THEN 'temporarily_unavailable'
                          ELSE mi.availability_status
                        END,
                        'prep_time_minutes', mi.prep_time_minutes,
                        'calories', mi.calories,
                        'serving_size', mi.serving_size,
                        'allergen_info', mi.allergen_info,
                        'variants', (
                          SELECT COALESCE(
                            jsonb_agg(
                              jsonb_build_object(
                                'id', v.id,
                                'name', v.name,
                                'price', v.price,
                                'is_available', v.is_available
                              ) ORDER BY v.display_order
                            ),
                            '[]'::jsonb
                          )
                          FROM public.menu_item_variants v
                          WHERE v.item_id = mi.id AND v.is_available = true
                        ),
                        'modifier_groups', (
                          SELECT COALESCE(
                            jsonb_agg(
                              jsonb_build_object(
                                'id', mg.id,
                                'name', mg.name,
                                'is_required', mg.is_required,
                                'min_selections', mg.min_selections,
                                'max_selections', mg.max_selections,
                                'options', (
                                  SELECT COALESCE(
                                    jsonb_agg(
                                      jsonb_build_object(
                                        'id', mo.id,
                                        'name', mo.name,
                                        'price', mo.price,
                                        'is_available', mo.is_available
                                      ) ORDER BY mo.display_order
                                    ),
                                    '[]'::jsonb
                                  )
                                  FROM public.modifier_options mo
                                  WHERE mo.group_id = mg.id AND mo.is_available = true
                                )
                              ) ORDER BY mg.display_order
                            ),
                            '[]'::jsonb
                          )
                          FROM public.modifier_groups mg
                          WHERE mg.item_id = mi.id
                        )
                      ) ORDER BY mi.display_order, mi.name
                    ),
                    '[]'::jsonb
                  )
                  FROM public.menu_items mi
                  LEFT JOIN public.outlet_item_overrides oio
                    ON oio.item_id = mi.id AND oio.outlet_id = v_ctx.outlet_id
                  WHERE mi.category_id = mc.id
                )
              ) ORDER BY mc.display_order, mc.name
            ),
            '[]'::jsonb
          )
          FROM public.menu_categories mc
          WHERE mc.menu_id = m.id AND mc.is_active = true
        )
      ) ORDER BY m.display_order, m.name
    ),
    '[]'::jsonb
  )
  INTO v_menus
  FROM public.menus m
  INNER JOIN public.outlet_menu_assignments oma ON oma.menu_id = m.id
  WHERE oma.outlet_id = v_ctx.outlet_id
    AND oma.is_active = true
    AND m.status = 'published';

  RETURN jsonb_build_object(
    'table', jsonb_build_object(
      'organisation_name', v_ctx.organisation_name,
      'outlet_name', v_ctx.outlet_name,
      'outlet_city', v_ctx.outlet_city,
      'outlet_address', v_ctx.outlet_address,
      'outlet_phone', v_ctx.outlet_phone,
      'logo_url', v_ctx.logo_url,
      'cover_image_url', v_ctx.cover_image_url,
      'accent_color', v_ctx.accent_color,
      'opening_hours_summary', v_ctx.opening_hours_summary,
      'section_name', v_ctx.section_name,
      'table_number', v_ctx.table_number,
      'capacity', v_ctx.capacity,
      'table_status', v_ctx.table_status
    ),
    'settings', jsonb_build_object(
      'currency', v_ctx.currency,
      'timezone', v_ctx.timezone,
      'tax_label', v_ctx.tax_label,
      'tax_percentage', v_ctx.tax_percentage,
      'service_charge_enabled', v_ctx.service_charge_enabled,
      'service_charge_percentage', v_ctx.service_charge_percentage,
      'require_customer_name', v_ctx.require_customer_name,
      'require_customer_phone', v_ctx.require_customer_phone
    ),
    'is_open_now', v_is_open,
    'business_hours', v_hours,
    'menus', v_menus
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_menu_by_qr(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_menu_by_qr(TEXT) TO anon, authenticated;

-- 9. Public RPC: Atomic server-side order creation with full price & modifier validation
CREATE OR REPLACE FUNCTION public.place_public_order(
  p_qr_token TEXT,
  p_idempotency_key TEXT,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_special_instructions TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ctx RECORD;
  v_existing RECORD;
  v_session_id UUID;
  v_order_id UUID;
  v_order_token TEXT;
  v_order_number TEXT;
  v_item JSONB;
  v_menu_item RECORD;
  v_variant RECORD;
  v_variant_name TEXT;
  v_unit_price NUMERIC(10,2);
  v_mod_total NUMERIC(10,2);
  v_line_total NUMERIC(10,2);
  v_subtotal NUMERIC(10,2) := 0.00;
  v_tax_amount NUMERIC(10,2) := 0.00;
  v_service_amount NUMERIC(10,2) := 0.00;
  v_total_amount NUMERIC(10,2) := 0.00;
  v_qty INTEGER;
  v_item_id UUID;
  v_variant_id UUID;
  v_order_item_id UUID;
  v_mod_ids UUID[];
  v_mg RECORD;
  v_selected_count INTEGER;
  v_mo RECORD;
  v_effective_min INTEGER;
BEGIN
  IF p_idempotency_key IS NULL OR char_length(trim(p_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'Invalid idempotency key';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  SELECT
    qt.organisation_id,
    qt.outlet_id,
    qt.table_id,
    rt.table_number,
    rt.status AS table_status,
    COALESCE(os.default_currency, 'INR') AS currency,
    COALESCE(os.tax_label, 'GST') AS tax_label,
    COALESCE(os.tax_percentage, 5.00) AS tax_percentage,
    COALESCE(os.service_charge_enabled, false) AS service_charge_enabled,
    COALESCE(os.service_charge_percentage, 0.00) AS service_charge_percentage,
    COALESCE(os.require_customer_name, false) AS require_customer_name,
    COALESCE(os.require_customer_phone, false) AS require_customer_phone
  INTO v_ctx
  FROM public.table_qr_tokens qt
  INNER JOIN public.restaurant_tables rt ON rt.id = qt.table_id
  INNER JOIN public.dining_sections ds ON ds.id = rt.section_id
  INNER JOIN public.restaurant_outlets ro ON ro.id = qt.outlet_id
  INNER JOIN public.organisations o ON o.id = qt.organisation_id
  LEFT JOIN public.outlet_settings os ON os.outlet_id = ro.id
  WHERE qt.token = p_qr_token
    AND qt.is_active = true
    AND rt.is_active = true
    AND ds.is_active = true
    AND ro.status = 'active'
    AND o.status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or inactive table QR code';
  END IF;

  IF v_ctx.table_status = 'out_of_service' THEN
    RAISE EXCEPTION 'This table is currently out of service';
  END IF;

  IF NOT public.is_outlet_currently_open(v_ctx.outlet_id) THEN
    RAISE EXCEPTION 'This outlet is currently closed for ordering';
  END IF;

  -- Idempotency check
  SELECT order_token, order_number, total_amount, currency, status
  INTO v_existing
  FROM public.orders
  WHERE outlet_id = v_ctx.outlet_id
    AND idempotency_key = trim(p_idempotency_key)
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_token', v_existing.order_token,
      'order_number', v_existing.order_number,
      'total_amount', v_existing.total_amount,
      'currency', v_existing.currency,
      'status', v_existing.status,
      'duplicate', true
    );
  END IF;

  IF v_ctx.require_customer_name AND (p_customer_name IS NULL OR char_length(trim(p_customer_name)) < 2) THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;

  IF v_ctx.require_customer_phone AND (p_customer_phone IS NULL OR char_length(trim(p_customer_phone)) < 6) THEN
    RAISE EXCEPTION 'Customer phone number is required';
  END IF;

  -- Find or create active table session
  SELECT id INTO v_session_id
  FROM public.table_sessions
  WHERE table_id = v_ctx.table_id AND status = 'active'
  ORDER BY started_at DESC
  LIMIT 1;

  IF v_session_id IS NULL THEN
    INSERT INTO public.table_sessions (organisation_id, outlet_id, table_id)
    VALUES (v_ctx.organisation_id, v_ctx.outlet_id, v_ctx.table_id)
    RETURNING id INTO v_session_id;
  END IF;

  v_order_number := 'WBL-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  INSERT INTO public.orders (
    order_number,
    idempotency_key,
    organisation_id,
    outlet_id,
    table_id,
    table_session_id,
    customer_name,
    customer_phone,
    special_instructions,
    currency,
    tax_label,
    tax_percentage,
    service_charge_percentage
  )
  VALUES (
    v_order_number,
    trim(p_idempotency_key),
    v_ctx.organisation_id,
    v_ctx.outlet_id,
    v_ctx.table_id,
    v_session_id,
    NULLIF(trim(COALESCE(p_customer_name, '')), ''),
    NULLIF(trim(COALESCE(p_customer_phone, '')), ''),
    NULLIF(trim(COALESCE(p_special_instructions, '')), ''),
    v_ctx.currency,
    v_ctx.tax_label,
    v_ctx.tax_percentage,
    CASE WHEN v_ctx.service_charge_enabled THEN v_ctx.service_charge_percentage ELSE 0.00 END
  )
  RETURNING id, order_token INTO v_order_id, v_order_token;

  -- Validate and snapshot every line item strictly from DB
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_item_id := (v_item->>'menu_item_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);
    v_variant_id := NULLIF(v_item->>'variant_id', '')::UUID;

    IF v_qty <= 0 OR v_qty > 99 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT
      mi.id,
      mi.name,
      mi.base_price,
      mi.discounted_price,
      mi.use_variant_pricing,
      mi.is_available,
      mi.availability_status,
      oio.price_override,
      COALESCE(oio.is_available, true) AS outlet_available
    INTO v_menu_item
    FROM public.menu_items mi
    INNER JOIN public.menus m ON m.id = mi.menu_id
    INNER JOIN public.outlet_menu_assignments oma ON oma.menu_id = m.id
    LEFT JOIN public.outlet_item_overrides oio
      ON oio.item_id = mi.id AND oio.outlet_id = v_ctx.outlet_id
    WHERE mi.id = v_item_id
      AND oma.outlet_id = v_ctx.outlet_id
      AND oma.is_active = true
      AND m.status = 'published'
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Menu item is not available at this outlet';
    END IF;

    IF NOT (v_menu_item.is_available AND v_menu_item.availability_status = 'available' AND v_menu_item.outlet_available) THEN
      RAISE EXCEPTION 'Item "%" is currently unavailable', v_menu_item.name;
    END IF;

    IF v_variant_id IS NOT NULL THEN
      SELECT id, name, price, is_available
      INTO v_variant
      FROM public.menu_item_variants
      WHERE id = v_variant_id AND item_id = v_menu_item.id
      LIMIT 1;

      IF NOT FOUND OR NOT v_variant.is_available THEN
        RAISE EXCEPTION 'Selected variant for "%" is unavailable', v_menu_item.name;
      END IF;
      v_variant_name := v_variant.name;
      v_unit_price := v_variant.price;
    ELSE
      IF v_menu_item.use_variant_pricing THEN
        RAISE EXCEPTION 'Please select a variant for "%"', v_menu_item.name;
      END IF;
      v_variant_name := NULL;
      v_unit_price := COALESCE(v_menu_item.price_override, v_menu_item.discounted_price, v_menu_item.base_price);
    END IF;

    SELECT COALESCE(ARRAY(
      SELECT (val)::UUID
      FROM jsonb_array_elements_text(COALESCE(v_item->'modifier_option_ids', '[]'::jsonb)) AS val
    ), '{}'::UUID[])
    INTO v_mod_ids;

    -- Validate modifier group constraints
    FOR v_mg IN
      SELECT id, name, is_required, min_selections, max_selections
      FROM public.modifier_groups
      WHERE item_id = v_menu_item.id
    LOOP
      SELECT COUNT(*)::INTEGER INTO v_selected_count
      FROM public.modifier_options mo
      WHERE mo.group_id = v_mg.id
        AND mo.id = ANY(v_mod_ids)
        AND mo.is_available = true;

      v_effective_min := CASE
        WHEN v_mg.is_required AND v_mg.min_selections = 0 THEN 1
        ELSE v_mg.min_selections
      END;

      IF v_selected_count < v_effective_min THEN
        RAISE EXCEPTION 'Please select at least % option(s) for "%"', v_effective_min, v_mg.name;
      END IF;

      IF v_selected_count > v_mg.max_selections THEN
        RAISE EXCEPTION 'Maximum % option(s) allowed for "%"', v_mg.max_selections, v_mg.name;
      END IF;
    END LOOP;

    -- Ensure no foreign/unavailable modifier_option_id was passed
    IF cardinality(v_mod_ids) > 0 THEN
      IF EXISTS (
        SELECT 1
        FROM unnest(v_mod_ids) AS req_id
        LEFT JOIN public.modifier_options mo ON mo.id = req_id
        LEFT JOIN public.modifier_groups mg ON mg.id = mo.group_id
        WHERE mo.id IS NULL OR mo.is_available = false OR mg.item_id <> v_menu_item.id
      ) THEN
        RAISE EXCEPTION 'Invalid or unavailable add-on selected for "%"', v_menu_item.name;
      END IF;
    END IF;

    SELECT COALESCE(SUM(mo.price), 0.00)
    INTO v_mod_total
    FROM public.modifier_options mo
    WHERE mo.id = ANY(v_mod_ids);

    v_line_total := ROUND((v_unit_price + v_mod_total) * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;

    INSERT INTO public.order_items (
      order_id,
      menu_item_id,
      variant_id,
      item_name_snapshot,
      variant_name_snapshot,
      unit_price_snapshot,
      modifiers_unit_total,
      quantity,
      line_total,
      special_instructions
    )
    VALUES (
      v_order_id,
      v_menu_item.id,
      v_variant_id,
      v_menu_item.name,
      v_variant_name,
      v_unit_price,
      v_mod_total,
      v_qty,
      v_line_total,
      NULLIF(trim(COALESCE(v_item->>'special_instructions', '')), '')
    )
    RETURNING id INTO v_order_item_id;

    FOR v_mo IN
      SELECT mo.id, mo.name, mo.price, mg.id AS group_id, mg.name AS group_name
      FROM public.modifier_options mo
      INNER JOIN public.modifier_groups mg ON mg.id = mo.group_id
      WHERE mo.id = ANY(v_mod_ids)
    LOOP
      INSERT INTO public.order_item_modifiers (
        order_item_id,
        modifier_group_id,
        modifier_option_id,
        group_name_snapshot,
        option_name_snapshot,
        price_snapshot
      )
      VALUES (
        v_order_item_id,
        v_mo.group_id,
        v_mo.id,
        v_mo.group_name,
        v_mo.name,
        v_mo.price
      );
    END LOOP;
  END LOOP;

  v_tax_amount := ROUND(v_subtotal * v_ctx.tax_percentage / 100.0, 2);
  IF v_ctx.service_charge_enabled THEN
    v_service_amount := ROUND(v_subtotal * v_ctx.service_charge_percentage / 100.0, 2);
  END IF;
  v_total_amount := v_subtotal + v_tax_amount + v_service_amount;

  UPDATE public.orders
  SET
    subtotal = v_subtotal,
    tax_amount = v_tax_amount,
    service_charge_amount = v_service_amount,
    total_amount = v_total_amount
  WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_token', v_order_token,
    'order_number', v_order_number,
    'total_amount', v_total_amount,
    'currency', v_ctx.currency,
    'status', 'received',
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_public_order(TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_public_order(TEXT, TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

-- 10. Public RPC: Fetch order status & snapshot by unguessable order_token
CREATE OR REPLACE FUNCTION public.get_public_order_status(p_order_token TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'order_token', o.order_token,
    'order_number', o.order_number,
    'status', o.status,
    'currency', o.currency,
    'subtotal', o.subtotal,
    'discount_amount', o.discount_amount,
    'tax_label', o.tax_label,
    'tax_percentage', o.tax_percentage,
    'tax_amount', o.tax_amount,
    'service_charge_percentage', o.service_charge_percentage,
    'service_charge_amount', o.service_charge_amount,
    'total_amount', o.total_amount,
    'customer_name', o.customer_name,
    'special_instructions', o.special_instructions,
    'created_at', o.created_at,
    'updated_at', o.updated_at,
    'organisation_name', org.name,
    'outlet_name', ro.name,
    'table_number', rt.table_number,
    'items', (
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'id', oi.id,
            'item_name', oi.item_name_snapshot,
            'variant_name', oi.variant_name_snapshot,
            'unit_price', oi.unit_price_snapshot,
            'modifiers_unit_total', oi.modifiers_unit_total,
            'quantity', oi.quantity,
            'line_total', oi.line_total,
            'special_instructions', oi.special_instructions,
            'modifiers', (
              SELECT COALESCE(
                jsonb_agg(
                  jsonb_build_object(
                    'group_name', oim.group_name_snapshot,
                    'option_name', oim.option_name_snapshot,
                    'price', oim.price_snapshot
                  )
                ),
                '[]'::jsonb
              )
              FROM public.order_item_modifiers oim
              WHERE oim.order_item_id = oi.id
            )
          ) ORDER BY oi.created_at
        ),
        '[]'::jsonb
      )
      FROM public.order_items oi
      WHERE oi.order_id = o.id
    )
  )
  FROM public.orders o
  INNER JOIN public.organisations org ON org.id = o.organisation_id
  INNER JOIN public.restaurant_outlets ro ON ro.id = o.outlet_id
  INNER JOIN public.restaurant_tables rt ON rt.id = o.table_id
  WHERE o.order_token = p_order_token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_order_status(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_order_status(TEXT) TO anon, authenticated;

-- 11. Public RPC: Rate-limited table service requests (Call Waiter, Water, Bill, Assistance)
CREATE OR REPLACE FUNCTION public.create_public_service_request(
  p_qr_token TEXT,
  p_request_type public.service_request_type,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ctx RECORD;
  v_recent_count INTEGER;
  v_session_id UUID;
  v_req_id UUID;
BEGIN
  SELECT qt.organisation_id, qt.outlet_id, qt.table_id
  INTO v_ctx
  FROM public.table_qr_tokens qt
  INNER JOIN public.restaurant_tables rt ON rt.id = qt.table_id
  INNER JOIN public.dining_sections ds ON ds.id = rt.section_id
  INNER JOIN public.restaurant_outlets ro ON ro.id = qt.outlet_id
  INNER JOIN public.organisations o ON o.id = qt.organisation_id
  WHERE qt.token = p_qr_token
    AND qt.is_active = true
    AND rt.is_active = true
    AND ds.is_active = true
    AND ro.status = 'active'
    AND o.status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or inactive table QR code';
  END IF;

  -- Duplicate & cooldown protection (60s per request type, max 3 requests in 2 minutes)
  SELECT COUNT(*)::INTEGER INTO v_recent_count
  FROM public.service_requests
  WHERE table_id = v_ctx.table_id
    AND (
      (request_type = p_request_type AND status = 'pending' AND created_at > NOW() - INTERVAL '60 seconds')
      OR created_at > NOW() - INTERVAL '2 minutes'
    );

  IF v_recent_count >= 3 OR EXISTS (
    SELECT 1 FROM public.service_requests
    WHERE table_id = v_ctx.table_id
      AND request_type = p_request_type
      AND status = 'pending'
      AND created_at > NOW() - INTERVAL '60 seconds'
  ) THEN
    RETURN jsonb_build_object(
      'rate_limited', true,
      'message', 'Your previous request is already with our staff. Please wait a moment.'
    );
  END IF;

  SELECT id INTO v_session_id
  FROM public.table_sessions
  WHERE table_id = v_ctx.table_id AND status = 'active'
  ORDER BY started_at DESC
  LIMIT 1;

  INSERT INTO public.service_requests (
    organisation_id,
    outlet_id,
    table_id,
    table_session_id,
    request_type,
    notes
  )
  VALUES (
    v_ctx.organisation_id,
    v_ctx.outlet_id,
    v_ctx.table_id,
    v_session_id,
    p_request_type,
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_req_id;

  RETURN jsonb_build_object(
    'rate_limited', false,
    'id', v_req_id,
    'request_type', p_request_type,
    'status', 'pending'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_public_service_request(TEXT, public.service_request_type, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_public_service_request(TEXT, public.service_request_type, TEXT) TO anon, authenticated;
