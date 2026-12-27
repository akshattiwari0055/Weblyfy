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
    COALESCE(NULLIF(trim(COALESCE(p_customer_name, '')), ''), 'Walk-in Customer'),
    NULLIF(trim(COALESCE(p_customer_phone, '')), ''),
    NULLIF(trim(COALESCE(p_customer_email, '')), ''),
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

REVOKE ALL ON FUNCTION public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_lite_storefront_order(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB) TO anon, authenticated;
