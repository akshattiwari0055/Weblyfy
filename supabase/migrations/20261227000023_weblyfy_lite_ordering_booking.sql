-- ============================================================================
-- WEBLYFY — PART 03: Customer Ordering, Appointment Booking & Order Tracking
-- ============================================================================

-- 1. Extend business_page_settings with Lite fulfilment, delivery, tax, payment & booking config
ALTER TABLE public.business_page_settings
  ADD COLUMN IF NOT EXISTS pickup_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS delivery_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS dine_in_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS pickup_instructions TEXT,
  ADD COLUMN IF NOT EXISTS estimated_prep_minutes INTEGER NOT NULL DEFAULT 20 CHECK (estimated_prep_minutes BETWEEN 1 AND 480),
  ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  ADD COLUMN IF NOT EXISTS free_delivery_above NUMERIC(10,2) CHECK (free_delivery_above IS NULL OR free_delivery_above >= 0),
  ADD COLUMN IF NOT EXISTS service_area_cities TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS service_area_postal_codes TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (tax_percentage >= 0 AND tax_percentage <= 50),
  ADD COLUMN IF NOT EXISTS pay_at_shop_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cod_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS online_payment_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS booking_auto_confirm BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS booking_cancellation_hours INTEGER NOT NULL DEFAULT 2 CHECK (booking_cancellation_hours BETWEEN 0 AND 168);

-- 2. Extend orders for Lite storefront ordering (reusing existing orders table)
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_source TEXT NOT NULL DEFAULT 'table_qr'
    CHECK (order_source IN ('table_qr', 'pos', 'storefront')),
  ADD COLUMN IF NOT EXISTS fulfilment_type TEXT NOT NULL DEFAULT 'dine_in'
    CHECK (fulfilment_type IN ('pickup', 'delivery', 'dine_in')),
  ADD COLUMN IF NOT EXISTS customer_email TEXT,
  ADD COLUMN IF NOT EXISTS delivery_address JSONB,
  ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'pay_at_shop'
    CHECK (payment_method IN ('pay_at_shop', 'cod', 'online', 'other')),
  ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  ADD COLUMN IF NOT EXISTS lite_status TEXT
    CHECK (lite_status IS NULL OR lite_status IN ('new', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'completed', 'rejected', 'cancelled')),
  ADD COLUMN IF NOT EXISTS estimated_prep_minutes INTEGER,
  ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_org_source_created
  ON public.orders(organisation_id, order_source, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_razorpay_order_id
  ON public.orders(razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;

-- 3. Order Status History (audit trail & customer timeline)
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order
  ON public.order_status_history(order_id, created_at ASC);

-- 4. Booking Availability Rules & Exceptions
CREATE TABLE IF NOT EXISTS public.booking_availability_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL UNIQUE REFERENCES public.organisations(id) ON DELETE CASCADE,
  working_days INTEGER[] NOT NULL DEFAULT '{1,2,3,4,5,6}'::integer[],
  open_time TEXT NOT NULL DEFAULT '09:00',
  close_time TEXT NOT NULL DEFAULT '20:00',
  break_start TEXT,
  break_end TEXT,
  slot_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (slot_duration_minutes BETWEEN 10 AND 240),
  max_bookings_per_slot INTEGER NOT NULL DEFAULT 1 CHECK (max_bookings_per_slot BETWEEN 1 AND 50),
  advance_booking_days INTEGER NOT NULL DEFAULT 14 CHECK (advance_booking_days BETWEEN 1 AND 90),
  min_notice_minutes INTEGER NOT NULL DEFAULT 60 CHECK (min_notice_minutes BETWEEN 0 AND 10080),
  buffer_minutes INTEGER NOT NULL DEFAULT 0 CHECK (buffer_minutes BETWEEN 0 AND 120),
  default_service_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (default_service_duration_minutes BETWEEN 10 AND 480),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.booking_slot_exceptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  exception_date DATE NOT NULL,
  is_closed BOOLEAN NOT NULL DEFAULT true,
  open_time TEXT,
  close_time TEXT,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organisation_id, exception_date)
);

-- 5. Appointment Bookings & Status History
CREATE TABLE IF NOT EXISTS public.lite_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  booking_number TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  service_item_id UUID REFERENCES public.menu_items(id) ON DELETE SET NULL,
  service_name_snapshot TEXT NOT NULL,
  service_price_snapshot NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (service_price_snapshot >= 0),
  duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes BETWEEN 5 AND 480),
  booking_date DATE NOT NULL,
  slot_start_time TEXT NOT NULL,
  slot_end_time TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'rejected', 'in_progress', 'completed', 'cancelled', 'no_show')),
  payment_method TEXT NOT NULL DEFAULT 'pay_at_shop'
    CHECK (payment_method IN ('pay_at_shop', 'online', 'other')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  cancellation_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_lite_bookings_org_idempotency UNIQUE (organisation_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_lite_bookings_org_date_slot
  ON public.lite_bookings(organisation_id, booking_date, slot_start_time);
CREATE INDEX IF NOT EXISTS idx_lite_bookings_token
  ON public.lite_bookings(booking_token);

CREATE TRIGGER set_lite_bookings_updated_at
  BEFORE UPDATE ON public.lite_bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.booking_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.lite_bookings(id) ON DELETE CASCADE,
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Webhook Deduplication Table (idempotent Razorpay webhook processing)
CREATE TABLE IF NOT EXISTS public.razorpay_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. RLS Policies
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_availability_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_slot_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lite_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.razorpay_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "osh_org_member" ON public.order_status_history;
CREATE POLICY "osh_org_member" ON public.order_status_history
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS "bar_org_member" ON public.booking_availability_rules;
CREATE POLICY "bar_org_member" ON public.booking_availability_rules
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS "bse_org_member" ON public.booking_slot_exceptions;
CREATE POLICY "bse_org_member" ON public.booking_slot_exceptions
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS "lb_org_member" ON public.lite_bookings;
CREATE POLICY "lb_org_member" ON public.lite_bookings
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

DROP POLICY IF EXISTS "bsh_org_member" ON public.booking_status_history;
CREATE POLICY "bsh_org_member" ON public.booking_status_history
  FOR ALL TO authenticated
  USING (public.is_org_member(organisation_id) OR public.is_platform_admin())
  WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());

-- 8. Upgrade get_public_business_page to include variants, modifier groups, fulfilment & booking config
CREATE OR REPLACE FUNCTION public.get_public_business_page(p_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_slug TEXT := lower(trim(COALESCE(p_slug, '')));
  v_redirect_slug TEXT;
  v_org RECORD;
  v_outlet RECORD;
  v_settings RECORD;
  v_branding RECORD;
  v_booking_rules RECORD;
  v_hours JSONB;
  v_categories JSONB;
  v_items JSONB;
BEGIN
  IF v_clean_slug = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_org
  FROM public.organisations
  WHERE slug = v_clean_slug
    AND status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    SELECT o.slug INTO v_redirect_slug
    FROM public.business_slug_history h
    INNER JOIN public.organisations o ON o.id = h.organisation_id
    WHERE h.old_slug = v_clean_slug
      AND o.status = 'approved'
    ORDER BY h.created_at DESC
    LIMIT 1;

    IF v_redirect_slug IS NOT NULL THEN
      RETURN jsonb_build_object('redirect_slug', v_redirect_slug);
    END IF;
    RETURN NULL;
  END IF;

  SELECT * INTO v_settings
  FROM public.business_page_settings
  WHERE organisation_id = v_org.id
  LIMIT 1;

  IF FOUND AND v_settings.is_published = false THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_branding
  FROM public.organisation_branding
  WHERE organisation_id = v_org.id
  LIMIT 1;

  SELECT * INTO v_outlet
  FROM public.restaurant_outlets
  WHERE organisation_id = v_org.id
    AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  SELECT * INTO v_booking_rules
  FROM public.booking_availability_rules
  WHERE organisation_id = v_org.id
  LIMIT 1;

  IF v_outlet.id IS NOT NULL THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'day_of_week', h.day_of_week,
          'is_open', h.is_open,
          'slots', h.slots
        ) ORDER BY h.day_of_week
      ),
      '[]'::jsonb
    ) INTO v_hours
    FROM public.outlet_business_hours h
    WHERE h.outlet_id = v_outlet.id;
  ELSE
    v_hours := '[]'::jsonb;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', mc.id,
        'name', mc.name,
        'description', mc.description,
        'display_order', mc.display_order
      ) ORDER BY mc.display_order, mc.created_at
    ),
    '[]'::jsonb
  ) INTO v_categories
  FROM public.menu_categories mc
  INNER JOIN public.menus m ON m.id = mc.menu_id
  WHERE mc.organisation_id = v_org.id
    AND mc.is_active = true
    AND m.status = 'published';

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', mi.id,
        'category_id', mi.category_id,
        'name', mi.name,
        'short_description', mi.short_description,
        'detailed_description', mi.detailed_description,
        'image_url', mi.image_url,
        'base_price', mi.base_price,
        'discounted_price', mi.discounted_price,
        'preparation_time_mins', mi.preparation_time_mins,
        'is_available', mi.is_available,
        'availability_status', mi.availability_status,
        'tags', mi.tags,
        'is_featured', (mi.id = ANY(COALESCE(v_settings.featured_item_ids, '{}'::uuid[]))),
        'variants', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', mv.id,
              'name', mv.name,
              'price', mv.price,
              'is_available', mv.is_available
            ) ORDER BY mv.display_order, mv.created_at
          )
          FROM public.menu_item_variants mv
          WHERE mv.menu_item_id = mi.id AND mv.is_available = true
        ), '[]'::jsonb),
        'modifier_groups', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', mg.id,
              'name', mg.name,
              'is_required', mg.is_required,
              'min_selections', mg.min_selections,
              'max_selections', mg.max_selections,
              'options', COALESCE((
                SELECT jsonb_agg(
                  jsonb_build_object(
                    'id', mo.id,
                    'name', mo.name,
                    'price', mo.price,
                    'is_available', mo.is_available
                  ) ORDER BY mo.display_order, mo.created_at
                )
                FROM public.menu_modifier_options mo
                WHERE mo.modifier_group_id = mg.id AND mo.is_available = true
              ), '[]'::jsonb)
            ) ORDER BY mg.display_order, mg.created_at
          )
          FROM public.menu_item_modifier_groups img
          INNER JOIN public.menu_modifier_groups mg ON mg.id = img.modifier_group_id
          WHERE img.menu_item_id = mi.id
        ), '[]'::jsonb)
      ) ORDER BY mi.display_order, mi.created_at
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.menu_items mi
  INNER JOIN public.menus m ON m.id = mi.menu_id
  WHERE mi.organisation_id = v_org.id
    AND m.status = 'published';

  RETURN jsonb_build_object(
    'name', v_org.name,
    'slug', v_org.slug,
    'business_mode', v_org.business_mode,
    'business_type', v_org.business_type,
    'interaction_mode', v_org.interaction_mode,
    'verified', (v_org.status = 'approved'),
    'description', v_org.description,
    'logo_url', COALESCE(v_branding.logo_url, v_org.logo_url),
    'cover_image_url', COALESCE(v_settings.cover_image_url, v_branding.cover_image_url),
    'accent_color', COALESCE(v_settings.accent_color, v_branding.primary_color, '#E62E4D'),
    'display_style', COALESCE(v_settings.display_style, 'modern'),
    'temporarily_unavailable', COALESCE(v_settings.temporarily_unavailable, false),
    'accepting_orders', COALESCE(v_settings.accepting_orders, true),
    'accepting_bookings', COALESCE(v_settings.accepting_bookings, true),
    'whatsapp_enabled', COALESCE(v_settings.whatsapp_enabled, false),
    'whatsapp_number', v_settings.whatsapp_number,
    'hide_out_of_stock', COALESCE(v_settings.hide_out_of_stock, false),
    'phone', COALESCE(v_org.phone, v_outlet.phone),
    'website', v_org.website,
    'address', COALESCE(v_org.full_address, v_outlet.address),
    'city', COALESCE(v_org.city, v_outlet.city),
    'postal_code', COALESCE(v_org.postal_code, v_outlet.postal_code),
    'timezone', COALESCE(v_outlet.timezone, 'Asia/Kolkata'),
    'instagram_url', v_branding.instagram_url,
    'facebook_url', v_branding.facebook_url,
    'fulfilment', jsonb_build_object(
      'pickup_enabled', COALESCE(v_settings.pickup_enabled, true),
      'delivery_enabled', COALESCE(v_settings.delivery_enabled, false),
      'dine_in_enabled', COALESCE(v_settings.dine_in_enabled, false),
      'pickup_instructions', v_settings.pickup_instructions,
      'estimated_prep_minutes', COALESCE(v_settings.estimated_prep_minutes, 20),
      'delivery_fee', COALESCE(v_settings.delivery_fee, 0),
      'free_delivery_above', v_settings.free_delivery_above,
      'service_area_cities', COALESCE(v_settings.service_area_cities, '{}'::text[]),
      'service_area_postal_codes', COALESCE(v_settings.service_area_postal_codes, '{}'::text[]),
      'tax_percentage', COALESCE(v_settings.tax_percentage, 0),
      'pay_at_shop_enabled', COALESCE(v_settings.pay_at_shop_enabled, true),
      'cod_enabled', COALESCE(v_settings.cod_enabled, true),
      'online_payment_enabled', COALESCE(v_settings.online_payment_enabled, false)
    ),
    'booking_config', jsonb_build_object(
      'auto_confirm', COALESCE(v_settings.booking_auto_confirm, false),
      'cancellation_hours', COALESCE(v_settings.booking_cancellation_hours, 2),
      'working_days', COALESCE(v_booking_rules.working_days, '{1,2,3,4,5,6}'::integer[]),
      'open_time', COALESCE(v_booking_rules.open_time, '09:00'),
      'close_time', COALESCE(v_booking_rules.close_time, '20:00'),
      'slot_duration_minutes', COALESCE(v_booking_rules.slot_duration_minutes, 30),
      'advance_booking_days', COALESCE(v_booking_rules.advance_booking_days, 14),
      'min_notice_minutes', COALESCE(v_booking_rules.min_notice_minutes, 60)
    ),
    'hours', v_hours,
    'categories', v_categories,
    'items', v_items
  );
END;
$$;

-- 9. Atomic Storefront Order Creation RPC (no client prices/totals trusted)
CREATE OR REPLACE FUNCTION public.place_lite_storefront_order(
  p_business_slug TEXT,
  p_idempotency_key TEXT,
  p_fulfilment_type TEXT,
  p_payment_method TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT DEFAULT NULL,
  p_special_instructions TEXT DEFAULT NULL,
  p_delivery_address JSONB DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_org RECORD;
  v_outlet RECORD;
  v_settings RECORD;
  v_existing RECORD;
  v_order_id UUID;
  v_order_token TEXT;
  v_order_number TEXT;
  v_item JSONB;
  v_db_item RECORD;
  v_db_variant RECORD;
  v_mod_id UUID;
  v_db_mod RECORD;
  v_qty INTEGER;
  v_unit_price NUMERIC(10,2);
  v_mod_total NUMERIC(10,2);
  v_line_total NUMERIC(10,2);
  v_subtotal NUMERIC(10,2) := 0;
  v_tax_pct NUMERIC(5,2) := 0;
  v_tax_amt NUMERIC(10,2) := 0;
  v_delivery_fee NUMERIC(10,2) := 0;
  v_total NUMERIC(10,2) := 0;
  v_prep_mins INTEGER := 20;
  v_payment_status TEXT := 'unpaid';
  v_city TEXT;
  v_postal TEXT;
  v_order_item_id UUID;
BEGIN
  IF p_idempotency_key IS NULL OR char_length(trim(p_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'Invalid idempotency key';
  END IF;

  IF p_customer_name IS NULL OR char_length(trim(p_customer_name)) < 2 THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;

  IF p_customer_phone IS NULL OR char_length(regexp_replace(p_customer_phone, '[^0-9]', '', 'g')) < 8 THEN
    RAISE EXCEPTION 'Valid mobile number is required';
  END IF;

  SELECT * INTO v_org
  FROM public.organisations
  WHERE slug = lower(trim(COALESCE(p_business_slug, '')))
    AND status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Business not found or inactive';
  END IF;

  SELECT * INTO v_outlet
  FROM public.restaurant_outlets
  WHERE organisation_id = v_org.id
    AND status = 'active'
  ORDER BY created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Business outlet is not active';
  END IF;

  -- Idempotency check
  SELECT id, order_token, order_number, total_amount, currency, payment_method, payment_status
  INTO v_existing
  FROM public.orders
  WHERE outlet_id = v_outlet.id
    AND idempotency_key = trim(p_idempotency_key)
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_id', v_existing.id,
      'order_token', v_existing.order_token,
      'order_number', v_existing.order_number,
      'total_amount', v_existing.total_amount,
      'currency', v_existing.currency,
      'payment_method', v_existing.payment_method,
      'payment_status', v_existing.payment_status,
      'duplicate', true
    );
  END IF;

  SELECT * INTO v_settings
  FROM public.business_page_settings
  WHERE organisation_id = v_org.id
  LIMIT 1;

  IF FOUND THEN
    IF v_settings.is_published = false OR v_settings.temporarily_unavailable = true OR v_settings.accepting_orders = false THEN
      RAISE EXCEPTION 'This business is currently not accepting orders';
    END IF;
  END IF;

  IF v_org.interaction_mode NOT IN ('ordering', 'both') THEN
    RAISE EXCEPTION 'Ordering is not enabled for this business';
  END IF;

  -- Validate fulfilment type against owner config
  IF p_fulfilment_type = 'pickup' AND NOT COALESCE(v_settings.pickup_enabled, true) THEN
    RAISE EXCEPTION 'Pickup is not enabled for this business';
  ELSIF p_fulfilment_type = 'delivery' AND NOT COALESCE(v_settings.delivery_enabled, false) THEN
    RAISE EXCEPTION 'Local delivery is not enabled for this business';
  ELSIF p_fulfilment_type = 'dine_in' AND NOT COALESCE(v_settings.dine_in_enabled, false) THEN
    RAISE EXCEPTION 'Dine-in ordering is not enabled on this storefront';
  ELSIF p_fulfilment_type NOT IN ('pickup', 'delivery', 'dine_in') THEN
    RAISE EXCEPTION 'Invalid fulfilment type';
  END IF;

  -- Validate delivery address & service area
  IF p_fulfilment_type = 'delivery' THEN
    IF p_delivery_address IS NULL OR NULLIF(trim(COALESCE(p_delivery_address->>'address', '')), '') IS NULL THEN
      RAISE EXCEPTION 'Delivery address is required';
    END IF;
    v_city := lower(trim(COALESCE(p_delivery_address->>'city', '')));
    v_postal := lower(trim(COALESCE(p_delivery_address->>'postal_code', '')));

    IF array_length(v_settings.service_area_cities, 1) > 0 THEN
      IF v_city = '' OR NOT EXISTS (
        SELECT 1 FROM unnest(v_settings.service_area_cities) AS c WHERE lower(trim(c)) = v_city
      ) THEN
        RAISE EXCEPTION 'Sorry, delivery is outside the configured service cities';
      END IF;
    END IF;

    IF array_length(v_settings.service_area_postal_codes, 1) > 0 THEN
      IF v_postal = '' OR NOT EXISTS (
        SELECT 1 FROM unnest(v_settings.service_area_postal_codes) AS pc WHERE lower(trim(pc)) = v_postal
      ) THEN
        RAISE EXCEPTION 'Sorry, delivery is not available for this postal code';
      END IF;
    END IF;
  END IF;

  -- Validate payment method
  IF p_payment_method = 'pay_at_shop' AND NOT COALESCE(v_settings.pay_at_shop_enabled, true) THEN
    RAISE EXCEPTION 'Pay at shop is not enabled';
  ELSIF p_payment_method = 'cod' AND NOT COALESCE(v_settings.cod_enabled, true) THEN
    RAISE EXCEPTION 'Cash on delivery is not enabled';
  ELSIF p_payment_method = 'online' AND NOT COALESCE(v_settings.online_payment_enabled, false) THEN
    RAISE EXCEPTION 'Online payment is not enabled for this business';
  ELSIF p_payment_method NOT IN ('pay_at_shop', 'cod', 'online') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  IF p_payment_method = 'online' THEN
    v_payment_status := 'pending';
  ELSE
    v_payment_status := 'unpaid';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  -- First pass: validate all items and compute authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);
    IF v_qty < 1 OR v_qty > 50 THEN
      RAISE EXCEPTION 'Item quantity must be between 1 and 50';
    END IF;

    SELECT mi.* INTO v_db_item
    FROM public.menu_items mi
    INNER JOIN public.menus m ON m.id = mi.menu_id
    WHERE mi.id = (v_item->>'itemId')::UUID
      AND mi.organisation_id = v_org.id
      AND m.status = 'published'
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'One or more selected products are no longer available';
    END IF;

    IF NOT v_db_item.is_available OR v_db_item.availability_status <> 'available' THEN
      RAISE EXCEPTION 'Product "%" is currently out of stock', v_db_item.name;
    END IF;

    v_unit_price := COALESCE(v_db_item.discounted_price, v_db_item.base_price);

    IF NULLIF(v_item->>'variantId', '') IS NOT NULL THEN
      SELECT * INTO v_db_variant
      FROM public.menu_item_variants
      WHERE id = (v_item->>'variantId')::UUID
        AND menu_item_id = v_db_item.id
        AND is_available = true
      LIMIT 1;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Selected variant for "%" is unavailable', v_db_item.name;
      END IF;
      v_unit_price := v_db_variant.price;
    END IF;

    v_mod_total := 0;
    IF v_item ? 'modifierOptionIds' AND jsonb_typeof(v_item->'modifierOptionIds') = 'array' THEN
      FOR v_mod_id IN SELECT (elem#>>'{}')::UUID FROM jsonb_array_elements(v_item->'modifierOptionIds') AS elem
      LOOP
        SELECT * INTO v_db_mod
        FROM public.menu_modifier_options
        WHERE id = v_mod_id AND is_available = true
        LIMIT 1;
        IF NOT FOUND THEN
          RAISE EXCEPTION 'Selected add-on for "%" is unavailable', v_db_item.name;
        END IF;
        v_mod_total := v_mod_total + v_db_mod.price;
      END LOOP;
    END IF;

    v_subtotal := v_subtotal + ((v_unit_price + v_mod_total) * v_qty);
  END LOOP;

  v_tax_pct := COALESCE(v_settings.tax_percentage, 0);
  v_tax_amt := round((v_subtotal * v_tax_pct) / 100.0, 2);

  IF p_fulfilment_type = 'delivery' THEN
    v_delivery_fee := COALESCE(v_settings.delivery_fee, 0);
    IF v_settings.free_delivery_above IS NOT NULL AND v_subtotal >= v_settings.free_delivery_above THEN
      v_delivery_fee := 0;
    END IF;
  END IF;

  v_total := v_subtotal + v_tax_amt + v_delivery_fee;
  v_prep_mins := COALESCE(v_settings.estimated_prep_minutes, 20);
  v_order_number := 'WL-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  INSERT INTO public.orders (
    order_number, idempotency_key, organisation_id, outlet_id, table_id,
    order_source, order_type, fulfilment_type,
    customer_name, customer_phone, customer_email, special_instructions,
    delivery_address, status, lite_status,
    payment_method, payment_status,
    currency, subtotal, tax_label, tax_percentage, tax_amount,
    delivery_fee, total_amount, estimated_prep_minutes
  )
  VALUES (
    v_order_number, trim(p_idempotency_key), v_org.id, v_outlet.id, NULL,
    'storefront',
    CASE WHEN p_fulfilment_type = 'delivery' THEN 'delivery' ELSE 'takeaway' END,
    p_fulfilment_type,
    trim(p_customer_name), trim(p_customer_phone), NULLIF(trim(COALESCE(p_customer_email, '')), ''),
    NULLIF(trim(COALESCE(p_special_instructions, '')), ''),
    p_delivery_address, 'received', 'new',
    p_payment_method, v_payment_status,
    'INR', v_subtotal, 'GST', v_tax_pct, v_tax_amt,
    v_delivery_fee, v_total, v_prep_mins
  )
  RETURNING id, order_token INTO v_order_id, v_order_token;

  -- Second pass: insert order items & modifiers snapshots
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    SELECT * INTO v_db_item FROM public.menu_items WHERE id = (v_item->>'itemId')::UUID;
    v_unit_price := COALESCE(v_db_item.discounted_price, v_db_item.base_price);
    v_db_variant := NULL;

    IF NULLIF(v_item->>'variantId', '') IS NOT NULL THEN
      SELECT * INTO v_db_variant FROM public.menu_item_variants WHERE id = (v_item->>'variantId')::UUID;
      v_unit_price := v_db_variant.price;
    END IF;

    v_mod_total := 0;
    IF v_item ? 'modifierOptionIds' AND jsonb_typeof(v_item->'modifierOptionIds') = 'array' THEN
      SELECT COALESCE(SUM(price), 0) INTO v_mod_total
      FROM public.menu_modifier_options
      WHERE id IN (SELECT (elem#>>'{}')::UUID FROM jsonb_array_elements(v_item->'modifierOptionIds') AS elem);
    END IF;

    v_line_total := (v_unit_price + v_mod_total) * v_qty;

    INSERT INTO public.order_items (
      order_id, menu_item_id, variant_id,
      item_name_snapshot, variant_name_snapshot,
      unit_price_snapshot, modifiers_unit_total,
      quantity, line_total, special_instructions
    )
    VALUES (
      v_order_id, v_db_item.id, v_db_variant.id,
      v_db_item.name, v_db_variant.name,
      v_unit_price, v_mod_total,
      v_qty, v_line_total, NULLIF(trim(COALESCE(v_item->>'instructions', '')), '')
    )
    RETURNING id INTO v_order_item_id;

    IF v_item ? 'modifierOptionIds' AND jsonb_typeof(v_item->'modifierOptionIds') = 'array' THEN
      INSERT INTO public.order_item_modifiers (
        order_item_id, modifier_option_id, option_name_snapshot, price_snapshot
      )
      SELECT v_order_item_id, mo.id, mo.name, mo.price
      FROM public.menu_modifier_options mo
      WHERE mo.id IN (SELECT (elem#>>'{}')::UUID FROM jsonb_array_elements(v_item->'modifierOptionIds') AS elem);
    END IF;
  END LOOP;

  INSERT INTO public.order_status_history (order_id, organisation_id, from_status, to_status, notes)
  VALUES (v_order_id, v_org.id, NULL, 'new', 'Order placed by customer');

  -- Notify active organisation owners/managers
  INSERT INTO public.notifications (user_id, title, message, type, metadata)
  SELECT m.user_id,
    'New Order ' || v_order_number,
    trim(p_customer_name) || ' placed a ' || p_fulfilment_type || ' order (' || to_char(v_total, 'FM999999990.00') || ' INR).',
    'order_received',
    jsonb_build_object('order_id', v_order_id, 'order_number', v_order_number, 'organisation_id', v_org.id)
  FROM public.memberships m
  WHERE m.organisation_id = v_org.id
    AND m.status = 'active'
    AND m.role IN ('restaurant_owner', 'hotel_owner', 'restaurant_manager');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_token', v_order_token,
    'order_number', v_order_number,
    'total_amount', v_total,
    'currency', 'INR',
    'payment_method', p_payment_method,
    'payment_status', v_payment_status,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB) TO anon, authenticated;

-- 10. Public Order Tracking RPC (safe fields only, no internal IDs exposed)
CREATE OR REPLACE FUNCTION public.get_lite_order_by_token(p_order_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_order RECORD;
  v_org RECORD;
  v_branding RECORD;
  v_items JSONB;
  v_history JSONB;
BEGIN
  IF p_order_token IS NULL OR char_length(trim(p_order_token)) < 12 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE order_token = trim(p_order_token)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT name, slug, phone, logo_url INTO v_org
  FROM public.organisations
  WHERE id = v_order.organisation_id
  LIMIT 1;

  SELECT logo_url INTO v_branding
  FROM public.organisation_branding
  WHERE organisation_id = v_order.organisation_id
  LIMIT 1;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'name', oi.item_name_snapshot,
        'variant_name', oi.variant_name_snapshot,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price_snapshot,
        'modifiers_unit_total', oi.modifiers_unit_total,
        'line_total', oi.line_total,
        'special_instructions', oi.special_instructions,
        'modifiers', COALESCE((
          SELECT jsonb_agg(jsonb_build_object('name', om.option_name_snapshot, 'price', om.price_snapshot))
          FROM public.order_item_modifiers om
          WHERE om.order_item_id = oi.id
        ), '[]'::jsonb)
      ) ORDER BY oi.created_at
    ),
    '[]'::jsonb
  ) INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'status', h.to_status,
        'notes', h.notes,
        'created_at', h.created_at
      ) ORDER BY h.created_at ASC
    ),
    '[]'::jsonb
  ) INTO v_history
  FROM public.order_status_history h
  WHERE h.order_id = v_order.id;

  RETURN jsonb_build_object(
    'order_token', v_order.order_token,
    'order_number', v_order.order_number,
    'fulfilment_type', v_order.fulfilment_type,
    'lite_status', COALESCE(v_order.lite_status, 'new'),
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'subtotal', v_order.subtotal,
    'tax_amount', v_order.tax_amount,
    'delivery_fee', v_order.delivery_fee,
    'total_amount', v_order.total_amount,
    'currency', v_order.currency,
    'estimated_prep_minutes', v_order.estimated_prep_minutes,
    'customer_name', v_order.customer_name,
    'special_instructions', v_order.special_instructions,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'business', jsonb_build_object(
      'name', v_org.name,
      'slug', v_org.slug,
      'phone', v_org.phone,
      'logo_url', COALESCE(v_branding.logo_url, v_org.logo_url)
    ),
    'items', v_items,
    'timeline', v_history
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_lite_order_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lite_order_by_token(TEXT) TO anon, authenticated;

-- 11. Owner Order Status Transition RPC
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

  INSERT INTO public.order_status_history (order_id, organisation_id, from_status, to_status, changed_by, notes)
  VALUES (v_order.id, v_order.organisation_id, v_curr, p_target_status, v_user_id, NULLIF(trim(COALESCE(p_notes, '')), ''));

  RETURN jsonb_build_object('success', true, 'status', p_target_status);
END;
$$;

REVOKE ALL ON FUNCTION public.transition_lite_order_status(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_lite_order_status(UUID, TEXT, TEXT) TO authenticated;

-- 12. Available Slots Calculation RPC (respects working days, breaks, exceptions, min notice & slot capacity)
CREATE OR REPLACE FUNCTION public.get_lite_available_slots(
  p_business_slug TEXT,
  p_booking_date DATE,
  p_service_item_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_org RECORD;
  v_settings RECORD;
  v_rules RECORD;
  v_exception RECORD;
  v_outlet_tz TEXT := 'Asia/Kolkata';
  v_day_of_week INTEGER;
  v_open_str TEXT;
  v_close_str TEXT;
  v_open_mins INTEGER;
  v_close_mins INTEGER;
  v_break_start_mins INTEGER;
  v_break_end_mins INTEGER;
  v_slot_dur INTEGER;
  v_buffer INTEGER;
  v_max_cap INTEGER;
  v_curr_mins INTEGER;
  v_now_local TIMESTAMP;
  v_today_local DATE;
  v_now_mins INTEGER;
  v_min_notice INTEGER;
  v_booked_count INTEGER;
  v_slot_start TEXT;
  v_slot_end TEXT;
  v_slots JSONB := '[]'::jsonb;
BEGIN
  SELECT * INTO v_org
  FROM public.organisations
  WHERE slug = lower(trim(COALESCE(p_business_slug, '')))
    AND status = 'approved'
  LIMIT 1;

  IF NOT FOUND OR v_org.interaction_mode NOT IN ('booking', 'both') THEN
    RETURN jsonb_build_object('available', false, 'reason', 'Booking unavailable', 'slots', '[]'::jsonb);
  END IF;

  SELECT * INTO v_settings FROM public.business_page_settings WHERE organisation_id = v_org.id LIMIT 1;
  IF FOUND AND (v_settings.is_published = false OR v_settings.temporarily_unavailable = true OR v_settings.accepting_bookings = false) THEN
    RETURN jsonb_build_object('available', false, 'reason', 'Not accepting bookings right now', 'slots', '[]'::jsonb);
  END IF;

  SELECT COALESCE(timezone, 'Asia/Kolkata') INTO v_outlet_tz
  FROM public.restaurant_outlets
  WHERE organisation_id = v_org.id AND status = 'active'
  ORDER BY created_at ASC LIMIT 1;

  SELECT * INTO v_rules FROM public.booking_availability_rules WHERE organisation_id = v_org.id LIMIT 1;

  v_slot_dur := COALESCE(v_rules.slot_duration_minutes, 30);
  v_buffer := COALESCE(v_rules.buffer_minutes, 0);
  v_max_cap := COALESCE(v_rules.max_bookings_per_slot, 1);
  v_min_notice := COALESCE(v_rules.min_notice_minutes, 60);
  v_open_str := COALESCE(v_rules.open_time, '09:00');
  v_close_str := COALESCE(v_rules.close_time, '20:00');

  v_now_local := NOW() AT TIME ZONE v_outlet_tz;
  v_today_local := v_now_local::DATE;
  v_now_mins := (EXTRACT(HOUR FROM v_now_local)::INTEGER * 60) + EXTRACT(MINUTE FROM v_now_local)::INTEGER;

  IF p_booking_date < v_today_local OR p_booking_date > (v_today_local + COALESCE(v_rules.advance_booking_days, 14)) THEN
    RETURN jsonb_build_object('available', false, 'reason', 'Date outside booking window', 'slots', '[]'::jsonb);
  END IF;

  -- Check exception date
  SELECT * INTO v_exception
  FROM public.booking_slot_exceptions
  WHERE organisation_id = v_org.id AND exception_date = p_booking_date
  LIMIT 1;

  IF FOUND THEN
    IF v_exception.is_closed THEN
      RETURN jsonb_build_object('available', false, 'reason', COALESCE(v_exception.reason, 'Closed on selected date'), 'slots', '[]'::jsonb);
    END IF;
    v_open_str := COALESCE(v_exception.open_time, v_open_str);
    v_close_str := COALESCE(v_exception.close_time, v_close_str);
  ELSE
    v_day_of_week := EXTRACT(DOW FROM p_booking_date)::INTEGER;
    IF NOT (v_day_of_week = ANY(COALESCE(v_rules.working_days, '{1,2,3,4,5,6}'::integer[]))) THEN
      RETURN jsonb_build_object('available', false, 'reason', 'Closed on this day of week', 'slots', '[]'::jsonb);
    END IF;
  END IF;

  v_open_mins := (split_part(v_open_str, ':', 1)::INTEGER * 60) + split_part(v_open_str, ':', 2)::INTEGER;
  v_close_mins := (split_part(v_close_str, ':', 1)::INTEGER * 60) + split_part(v_close_str, ':', 2)::INTEGER;

  IF v_rules.break_start IS NOT NULL AND v_rules.break_end IS NOT NULL THEN
    v_break_start_mins := (split_part(v_rules.break_start, ':', 1)::INTEGER * 60) + split_part(v_rules.break_start, ':', 2)::INTEGER;
    v_break_end_mins := (split_part(v_rules.break_end, ':', 1)::INTEGER * 60) + split_part(v_rules.break_end, ':', 2)::INTEGER;
  END IF;

  v_curr_mins := v_open_mins;
  WHILE (v_curr_mins + v_slot_dur) <= v_close_mins LOOP
    -- Skip break overlap
    IF v_break_start_mins IS NULL OR NOT (v_curr_mins < v_break_end_mins AND (v_curr_mins + v_slot_dur) > v_break_start_mins) THEN
      -- Enforce min notice for today
      IF p_booking_date > v_today_local OR (v_curr_mins >= v_now_mins + v_min_notice) THEN
        v_slot_start := lpad((v_curr_mins / 60)::TEXT, 2, '0') || ':' || lpad((v_curr_mins % 60)::TEXT, 2, '0');
        v_slot_end := lpad(((v_curr_mins + v_slot_dur) / 60)::TEXT, 2, '0') || ':' || lpad(((v_curr_mins + v_slot_dur) % 60)::TEXT, 2, '0');

        SELECT COUNT(*) INTO v_booked_count
        FROM public.lite_bookings
        WHERE organisation_id = v_org.id
          AND booking_date = p_booking_date
          AND slot_start_time = v_slot_start
          AND status IN ('pending', 'confirmed', 'in_progress');

        IF v_booked_count < v_max_cap THEN
          v_slots := v_slots || jsonb_build_object(
            'start_time', v_slot_start,
            'end_time', v_slot_end,
            'remaining_capacity', (v_max_cap - v_booked_count)
          );
        END IF;
      END IF;
    END IF;
    v_curr_mins := v_curr_mins + v_slot_dur + v_buffer;
  END LOOP;

  RETURN jsonb_build_object('available', true, 'slots', v_slots);
END;
$$;

REVOKE ALL ON FUNCTION public.get_lite_available_slots(TEXT, DATE, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lite_available_slots(TEXT, DATE, UUID) TO anon, authenticated;

-- 13. Concurrency-Safe Appointment Booking RPC (advisory transaction lock prevents double booking)
CREATE OR REPLACE FUNCTION public.create_lite_booking(
  p_business_slug TEXT,
  p_idempotency_key TEXT,
  p_service_item_id UUID,
  p_booking_date DATE,
  p_slot_start_time TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_org RECORD;
  v_outlet RECORD;
  v_settings RECORD;
  v_rules RECORD;
  v_service RECORD;
  v_existing RECORD;
  v_slots_res JSONB;
  v_slot_valid BOOLEAN := false;
  v_slot_end TEXT;
  v_slot_dur INTEGER;
  v_max_cap INTEGER;
  v_booked_count INTEGER;
  v_status TEXT;
  v_booking_id UUID;
  v_booking_token TEXT;
  v_booking_number TEXT;
BEGIN
  IF p_idempotency_key IS NULL OR char_length(trim(p_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'Invalid idempotency key';
  END IF;

  IF p_customer_name IS NULL OR char_length(trim(p_customer_name)) < 2 THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;

  IF p_customer_phone IS NULL OR char_length(regexp_replace(p_customer_phone, '[^0-9]', '', 'g')) < 8 THEN
    RAISE EXCEPTION 'Valid mobile number is required';
  END IF;

  SELECT * INTO v_org
  FROM public.organisations
  WHERE slug = lower(trim(COALESCE(p_business_slug, '')))
    AND status = 'approved'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Business not found or inactive';
  END IF;

  -- Idempotency check
  SELECT id, booking_token, booking_number, status
  INTO v_existing
  FROM public.lite_bookings
  WHERE organisation_id = v_org.id
    AND idempotency_key = trim(p_idempotency_key)
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'booking_id', v_existing.id,
      'booking_token', v_existing.booking_token,
      'booking_number', v_existing.booking_number,
      'status', v_existing.status,
      'duplicate', true
    );
  END IF;

  -- Transaction-scoped advisory lock per (org, date, slot) to prevent concurrent overbooking
  PERFORM pg_advisory_xact_lock(hashtext(v_org.id::text || ':' || p_booking_date::text || ':' || p_slot_start_time));

  SELECT * INTO v_outlet
  FROM public.restaurant_outlets
  WHERE organisation_id = v_org.id AND status = 'active'
  ORDER BY created_at ASC LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active outlet not found';
  END IF;

  SELECT * INTO v_settings FROM public.business_page_settings WHERE organisation_id = v_org.id LIMIT 1;
  SELECT * INTO v_rules FROM public.booking_availability_rules WHERE organisation_id = v_org.id LIMIT 1;

  SELECT mi.* INTO v_service
  FROM public.menu_items mi
  INNER JOIN public.menus m ON m.id = mi.menu_id
  WHERE mi.id = p_service_item_id
    AND mi.organisation_id = v_org.id
    AND m.status = 'published'
    AND mi.is_available = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected service is unavailable';
  END IF;

  v_slots_res := public.get_lite_available_slots(p_business_slug, p_booking_date, p_service_item_id);
  IF NOT COALESCE((v_slots_res->>'available')::BOOLEAN, false) THEN
    RAISE EXCEPTION '%', COALESCE(v_slots_res->>'reason', 'Bookings unavailable for selected date');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_slots_res->'slots') AS s
    WHERE s->>'start_time' = p_slot_start_time
  ) INTO v_slot_valid;

  IF NOT v_slot_valid THEN
    RAISE EXCEPTION 'Selected time slot is no longer available. Please choose another slot.';
  END IF;

  SELECT s->>'end_time' INTO v_slot_end
  FROM jsonb_array_elements(v_slots_res->'slots') AS s
  WHERE s->>'start_time' = p_slot_start_time
  LIMIT 1;

  v_slot_dur := COALESCE(v_rules.slot_duration_minutes, 30);
  v_max_cap := COALESCE(v_rules.max_bookings_per_slot, 1);

  SELECT COUNT(*) INTO v_booked_count
  FROM public.lite_bookings
  WHERE organisation_id = v_org.id
    AND booking_date = p_booking_date
    AND slot_start_time = p_slot_start_time
    AND status IN ('pending', 'confirmed', 'in_progress');

  IF v_booked_count >= v_max_cap THEN
    RAISE EXCEPTION 'Selected slot has reached maximum capacity';
  END IF;

  v_status := CASE WHEN COALESCE(v_settings.booking_auto_confirm, false) THEN 'confirmed' ELSE 'pending' END;
  v_booking_number := 'BK-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  INSERT INTO public.lite_bookings (
    booking_number, idempotency_key, organisation_id, outlet_id,
    service_item_id, service_name_snapshot, service_price_snapshot, duration_minutes,
    booking_date, slot_start_time, slot_end_time,
    customer_name, customer_phone, customer_email, notes,
    status, payment_method, payment_status
  )
  VALUES (
    v_booking_number, trim(p_idempotency_key), v_org.id, v_outlet.id,
    v_service.id, v_service.name, COALESCE(v_service.discounted_price, v_service.base_price), v_slot_dur,
    p_booking_date, p_slot_start_time, COALESCE(v_slot_end, p_slot_start_time),
    trim(p_customer_name), trim(p_customer_phone), NULLIF(trim(COALESCE(p_customer_email, '')), ''),
    NULLIF(trim(COALESCE(p_notes, '')), ''),
    v_status, 'pay_at_shop', 'unpaid'
  )
  RETURNING id, booking_token INTO v_booking_id, v_booking_token;

  INSERT INTO public.booking_status_history (booking_id, organisation_id, from_status, to_status, notes)
  VALUES (
    v_booking_id, v_org.id, NULL, v_status,
    CASE WHEN v_status = 'confirmed' THEN 'Automatically confirmed' ELSE 'Awaiting business confirmation' END
  );

  INSERT INTO public.notifications (user_id, title, message, type, metadata)
  SELECT m.user_id,
    'New Booking ' || v_booking_number,
    trim(p_customer_name) || ' booked ' || v_service.name || ' on ' || p_booking_date::text || ' at ' || p_slot_start_time || '.',
    'booking_received',
    jsonb_build_object('booking_id', v_booking_id, 'booking_number', v_booking_number, 'organisation_id', v_org.id)
  FROM public.memberships m
  WHERE m.organisation_id = v_org.id
    AND m.status = 'active'
    AND m.role IN ('restaurant_owner', 'hotel_owner', 'restaurant_manager');

  RETURN jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_token', v_booking_token,
    'booking_number', v_booking_number,
    'status', v_status,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_lite_booking(TEXT, TEXT, UUID, DATE, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_lite_booking(TEXT, TEXT, UUID, DATE, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- 14. Public Booking Tracking & Policy-Checked Cancellation RPCs
CREATE OR REPLACE FUNCTION public.get_lite_booking_by_token(p_booking_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_bk RECORD;
  v_org RECORD;
  v_settings RECORD;
  v_branding RECORD;
  v_history JSONB;
BEGIN
  IF p_booking_token IS NULL OR char_length(trim(p_booking_token)) < 12 THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_bk
  FROM public.lite_bookings
  WHERE booking_token = trim(p_booking_token)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT name, slug, phone, logo_url, full_address, city INTO v_org
  FROM public.organisations WHERE id = v_bk.organisation_id LIMIT 1;

  SELECT booking_cancellation_hours INTO v_settings
  FROM public.business_page_settings WHERE organisation_id = v_bk.organisation_id LIMIT 1;

  SELECT logo_url INTO v_branding
  FROM public.organisation_branding WHERE organisation_id = v_bk.organisation_id LIMIT 1;

  SELECT COALESCE(
    jsonb_agg(jsonb_build_object('status', h.to_status, 'notes', h.notes, 'created_at', h.created_at) ORDER BY h.created_at ASC),
    '[]'::jsonb
  ) INTO v_history
  FROM public.booking_status_history h
  WHERE h.booking_id = v_bk.id;

  RETURN jsonb_build_object(
    'booking_token', v_bk.booking_token,
    'booking_number', v_bk.booking_number,
    'service_name', v_bk.service_name_snapshot,
    'service_price', v_bk.service_price_snapshot,
    'duration_minutes', v_bk.duration_minutes,
    'booking_date', v_bk.booking_date,
    'slot_start_time', v_bk.slot_start_time,
    'slot_end_time', v_bk.slot_end_time,
    'customer_name', v_bk.customer_name,
    'status', v_bk.status,
    'payment_method', v_bk.payment_method,
    'payment_status', v_bk.payment_status,
    'notes', v_bk.notes,
    'cancellation_hours', COALESCE(v_settings.booking_cancellation_hours, 2),
    'created_at', v_bk.created_at,
    'business', jsonb_build_object(
      'name', v_org.name,
      'slug', v_org.slug,
      'phone', v_org.phone,
      'address', v_org.full_address,
      'city', v_org.city,
      'logo_url', COALESCE(v_branding.logo_url, v_org.logo_url)
    ),
    'timeline', v_history
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_lite_booking_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lite_booking_by_token(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.cancel_lite_booking_by_token(
  p_booking_token TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_bk RECORD;
  v_settings RECORD;
  v_outlet_tz TEXT := 'Asia/Kolkata';
  v_appt_ts TIMESTAMP;
  v_now_local TIMESTAMP;
  v_cancel_hours INTEGER := 2;
BEGIN
  SELECT * INTO v_bk
  FROM public.lite_bookings
  WHERE booking_token = trim(COALESCE(p_booking_token, ''))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_bk.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'This booking cannot be cancelled in its current status (%)', v_bk.status;
  END IF;

  SELECT booking_cancellation_hours INTO v_settings
  FROM public.business_page_settings WHERE organisation_id = v_bk.organisation_id LIMIT 1;

  v_cancel_hours := COALESCE(v_settings.booking_cancellation_hours, 2);

  SELECT COALESCE(timezone, 'Asia/Kolkata') INTO v_outlet_tz
  FROM public.restaurant_outlets WHERE id = v_bk.outlet_id LIMIT 1;

  v_appt_ts := (v_bk.booking_date::text || ' ' || v_bk.slot_start_time)::TIMESTAMP;
  v_now_local := NOW() AT TIME ZONE v_outlet_tz;

  IF v_cancel_hours > 0 AND (v_appt_ts - v_now_local) < make_interval(hours => v_cancel_hours) THEN
    RAISE EXCEPTION 'Cancellations must be made at least % hours before the appointment', v_cancel_hours;
  END IF;

  UPDATE public.lite_bookings
  SET status = 'cancelled',
      cancellation_reason = NULLIF(trim(COALESCE(p_reason, '')), ''),
      cancelled_at = NOW(),
      updated_at = NOW()
  WHERE id = v_bk.id;

  INSERT INTO public.booking_status_history (booking_id, organisation_id, from_status, to_status, notes)
  VALUES (v_bk.id, v_bk.organisation_id, v_bk.status, 'cancelled', COALESCE(NULLIF(trim(p_reason), ''), 'Cancelled by customer'));

  RETURN jsonb_build_object('success', true, 'status', 'cancelled');
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_lite_booking_by_token(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_lite_booking_by_token(TEXT, TEXT) TO anon, authenticated;

-- 15. Owner Booking Status Transition RPC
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

  IF p_target_status NOT IN ('confirmed', 'rejected', 'in_progress', 'completed', 'cancelled', 'no_show') THEN
    RAISE EXCEPTION 'Invalid booking status';
  END IF;

  UPDATE public.lite_bookings
  SET status = p_target_status,
      updated_at = NOW()
  WHERE id = v_bk.id;

  INSERT INTO public.booking_status_history (booking_id, organisation_id, from_status, to_status, changed_by, notes)
  VALUES (v_bk.id, v_bk.organisation_id, v_bk.status, p_target_status, v_user_id, NULLIF(trim(COALESCE(p_notes, '')), ''));

  RETURN jsonb_build_object('success', true, 'status', p_target_status);
END;
$$;

REVOKE ALL ON FUNCTION public.transition_lite_booking_status(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_lite_booking_status(UUID, TEXT, TEXT) TO authenticated;
