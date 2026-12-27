-- Packing charge configuration for owners and optional packing fee on Lite orders
ALTER TABLE public.business_page_settings
  ADD COLUMN IF NOT EXISTS packing_charge NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (packing_charge >= 0);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS packing_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (packing_fee >= 0),
  ADD COLUMN IF NOT EXISTS wants_packing BOOLEAN NOT NULL DEFAULT false;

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
        'preparation_time_mins', mi.prep_time_minutes,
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
          WHERE mv.item_id = mi.id AND mv.is_available = true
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
                FROM public.modifier_options mo
                WHERE mo.group_id = mg.id AND mo.is_available = true
              ), '[]'::jsonb)
            ) ORDER BY mg.display_order, mg.created_at
          )
          FROM public.modifier_groups mg
          WHERE mg.item_id = mi.id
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
      'packing_charge', COALESCE(v_settings.packing_charge, 0),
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

DROP FUNCTION IF EXISTS public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB);

-- Fix place_lite_storefront_order: use public.modifier_options and allow optional customer name/phone
-- 9. Atomic Storefront Order Creation RPC (no client prices/totals trusted)
CREATE OR REPLACE FUNCTION public.place_lite_storefront_order(
  p_business_slug TEXT,
  p_idempotency_key TEXT,
  p_fulfilment_type TEXT,
  p_payment_method TEXT,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_customer_email TEXT DEFAULT NULL,
  p_special_instructions TEXT DEFAULT NULL,
  p_delivery_address JSONB DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb,
  p_wants_packing BOOLEAN DEFAULT false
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
  v_variant_id UUID;
  v_variant_name TEXT;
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
  v_packing_fee NUMERIC(10,2) := 0;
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

  -- Name and mobile number are optional for quick storefront checkout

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
        FROM public.modifier_options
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

  IF p_wants_packing = true THEN
    v_packing_fee := COALESCE(v_settings.packing_charge, 0);
  END IF;

  v_total := v_subtotal + v_tax_amt + v_delivery_fee + v_packing_fee;
  v_prep_mins := COALESCE(v_settings.estimated_prep_minutes, 20);
  v_order_number := 'WL-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  INSERT INTO public.orders (
    order_number, idempotency_key, organisation_id, outlet_id, table_id,
    order_source, order_type, fulfilment_type,
    customer_name, customer_phone, customer_email, special_instructions,
    delivery_address, status, lite_status,
    payment_method, payment_status,
    currency, subtotal, tax_label, tax_percentage, tax_amount,
    delivery_fee, packing_fee, wants_packing, total_amount, estimated_prep_minutes
  )
  VALUES (
    v_order_number, trim(p_idempotency_key), v_org.id, v_outlet.id, NULL,
    'storefront',
    CASE WHEN p_fulfilment_type = 'delivery' THEN 'delivery' ELSE 'takeaway' END,
    p_fulfilment_type,
    COALESCE(NULLIF(trim(COALESCE(p_customer_name, '')), ''), 'Walk-in Customer'),
    NULLIF(trim(COALESCE(p_customer_phone, '')), ''),
    NULLIF(trim(COALESCE(p_customer_email, '')), ''),
    NULLIF(trim(COALESCE(p_special_instructions, '')), ''),
    p_delivery_address, 'received', 'new',
    p_payment_method, v_payment_status,
    'INR', v_subtotal, 'GST', v_tax_pct, v_tax_amt,
    v_delivery_fee, v_packing_fee, COALESCE(p_wants_packing, false), v_total, v_prep_mins
  )
  RETURNING id, order_token INTO v_order_id, v_order_token;

  -- Second pass: insert order items & modifiers snapshots
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    SELECT * INTO v_db_item FROM public.menu_items WHERE id = (v_item->>'itemId')::UUID;
    v_unit_price := COALESCE(v_db_item.discounted_price, v_db_item.base_price);
    v_variant_id := NULL;
    v_variant_name := NULL;

    IF NULLIF(v_item->>'variantId', '') IS NOT NULL THEN
      SELECT * INTO v_db_variant FROM public.menu_item_variants WHERE id = (v_item->>'variantId')::UUID;
      v_unit_price := v_db_variant.price;
      v_variant_id := v_db_variant.id;
      v_variant_name := v_db_variant.name;
    END IF;

    v_mod_total := 0;
    IF v_item ? 'modifierOptionIds' AND jsonb_typeof(v_item->'modifierOptionIds') = 'array' THEN
      SELECT COALESCE(SUM(price), 0) INTO v_mod_total
      FROM public.modifier_options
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
      v_order_id, v_db_item.id, v_variant_id,
      v_db_item.name, v_variant_name,
      v_unit_price, v_mod_total,
      v_qty, v_line_total, NULLIF(trim(COALESCE(v_item->>'instructions', '')), '')
    )
    RETURNING id INTO v_order_item_id;

    IF v_item ? 'modifierOptionIds' AND jsonb_typeof(v_item->'modifierOptionIds') = 'array' THEN
      INSERT INTO public.order_item_modifiers (
        order_item_id, modifier_option_id, option_name_snapshot, price_snapshot
      )
      SELECT v_order_item_id, mo.id, mo.name, mo.price
      FROM public.modifier_options mo
      WHERE mo.id IN (SELECT (elem#>>'{}')::UUID FROM jsonb_array_elements(v_item->'modifierOptionIds') AS elem);
    END IF;
  END LOOP;

  INSERT INTO public.order_status_history (
    order_id, outlet_id, organisation_id, from_status, to_status, lite_status, notes
  )
  VALUES (
    v_order_id, v_outlet.id, v_org.id, NULL, 'received'::public.order_status, 'new', 'Order placed by customer'
  );

  -- Notify active organisation owners/managers
  INSERT INTO public.notifications (user_id, title, message, event_type, action_url, metadata)
  SELECT m.user_id,
    'New Order ' || v_order_number,
    COALESCE(NULLIF(trim(COALESCE(p_customer_name, '')), ''), 'Walk-in Customer') || ' placed a ' || p_fulfilment_type || ' order (' || to_char(v_total, 'FM999999990.00') || ' INR).',
    'order_received',
    '/dashboard/lite/orders/' || v_order_id::text,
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

REVOKE ALL ON FUNCTION public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, BOOLEAN) TO anon, authenticated;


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
        'status', COALESCE(h.lite_status, h.to_status::text),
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
    'packing_fee', COALESCE(v_order.packing_fee, 0),
    'wants_packing', COALESCE(v_order.wants_packing, false),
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

