-- Fix: avoid assigning field on unassigned RECORD v_variant in order RPCs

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
SET search_path = public, extensions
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

-- 8. POS Order Creation RPC (reuses central orders table & feeds KDS)
CREATE OR REPLACE FUNCTION public.create_pos_order(
  p_outlet_id UUID,
  p_order_type TEXT,
  p_table_id UUID DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_special_instructions TEXT DEFAULT NULL,
  p_items JSONB DEFAULT '[]'::jsonb,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_outlet RECORD;
  v_existing RECORD;
  v_session_id UUID;
  v_order_id UUID;
  v_order_token TEXT;
  v_order_number TEXT;
  v_item JSONB;
  v_menu_item RECORD;
  v_variant RECORD;
  v_variant_name TEXT;
  v_unit_price NUMERIC(12,2);
  v_mod_total NUMERIC(12,2);
  v_line_total NUMERIC(12,2);
  v_subtotal NUMERIC(12,2) := 0.00;
  v_tax_amount NUMERIC(12,2) := 0.00;
  v_service_amount NUMERIC(12,2) := 0.00;
  v_total_amount NUMERIC(12,2) := 0.00;
  v_qty INTEGER;
  v_item_id UUID;
  v_variant_id UUID;
  v_order_item_id UUID;
  v_mod_ids UUID[];
  v_mo RECORD;
  v_idem TEXT := COALESCE(NULLIF(trim(COALESCE(p_idempotency_key, '')), ''), encode(gen_random_bytes(12), 'hex'));
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (public.is_platform_admin() OR public.has_outlet_role(
    p_outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[]
  )) THEN
    RAISE EXCEPTION 'You do not have POS permission for this outlet';
  END IF;

  SELECT
    ro.*,
    COALESCE(os.default_currency, 'INR') AS currency,
    COALESCE(os.tax_label, 'GST') AS tax_label,
    COALESCE(os.tax_percentage, 5.00) AS tax_percentage,
    COALESCE(os.service_charge_enabled, false) AS service_charge_enabled,
    COALESCE(os.service_charge_percentage, 0.00) AS service_charge_percentage
  INTO v_outlet
  FROM public.restaurant_outlets ro
  LEFT JOIN public.outlet_settings os ON os.outlet_id = ro.id
  WHERE ro.id = p_outlet_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Outlet not found';
  END IF;

  IF p_order_type = 'dine_in' AND p_table_id IS NULL THEN
    RAISE EXCEPTION 'Please select a table for dine-in orders';
  END IF;

  SELECT id, order_token, order_number, total_amount
  INTO v_existing
  FROM public.orders
  WHERE outlet_id = p_outlet_id AND idempotency_key = v_idem
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_id', v_existing.id,
      'order_token', v_existing.order_token,
      'order_number', v_existing.order_number,
      'total_amount', v_existing.total_amount,
      'duplicate', true
    );
  END IF;

  IF p_table_id IS NOT NULL THEN
    SELECT id INTO v_session_id
    FROM public.table_sessions
    WHERE table_id = p_table_id AND status = 'active'
    ORDER BY started_at DESC
    LIMIT 1;

    IF v_session_id IS NULL THEN
      INSERT INTO public.table_sessions (organisation_id, outlet_id, table_id)
      VALUES (v_outlet.organisation_id, p_outlet_id, p_table_id)
      RETURNING id INTO v_session_id;
    END IF;
  END IF;

  v_order_number := 'POS-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  INSERT INTO public.orders (
    order_number, idempotency_key, organisation_id, outlet_id, table_id,
    table_session_id, order_type, customer_name, customer_phone, special_instructions,
    currency, tax_label, tax_percentage, service_charge_percentage
  )
  VALUES (
    v_order_number, v_idem, v_outlet.organisation_id, p_outlet_id, p_table_id,
    v_session_id, p_order_type, NULLIF(trim(COALESCE(p_customer_name, '')), ''),
    NULLIF(trim(COALESCE(p_customer_phone, '')), ''),
    NULLIF(trim(COALESCE(p_special_instructions, '')), ''),
    v_outlet.currency, v_outlet.tax_label, v_outlet.tax_percentage,
    CASE WHEN v_outlet.service_charge_enabled THEN v_outlet.service_charge_percentage ELSE 0.00 END
  )
  RETURNING id, order_token INTO v_order_id, v_order_token;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_item_id := (v_item->>'menu_item_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);
    v_variant_id := NULLIF(v_item->>'variant_id', '')::UUID;

    IF v_qty <= 0 OR v_qty > 99 THEN
      RAISE EXCEPTION 'Invalid quantity';
    END IF;

    SELECT mi.id, mi.name, mi.base_price, mi.discounted_price, mi.use_variant_pricing, oio.price_override
    INTO v_menu_item
    FROM public.menu_items mi
    LEFT JOIN public.outlet_item_overrides oio ON oio.item_id = mi.id AND oio.outlet_id = p_outlet_id
    WHERE mi.id = v_item_id AND mi.organisation_id = v_outlet.organisation_id
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Menu item not found';
    END IF;

    IF v_variant_id IS NOT NULL THEN
      SELECT id, name, price INTO v_variant
      FROM public.menu_item_variants
      WHERE id = v_variant_id AND item_id = v_menu_item.id;
      IF NOT FOUND THEN RAISE EXCEPTION 'Variant not found'; END IF;
      v_variant_name := v_variant.name;
      v_unit_price := v_variant.price;
    ELSE
      v_variant_name := NULL;
      v_unit_price := COALESCE(v_menu_item.price_override, v_menu_item.discounted_price, v_menu_item.base_price);
    END IF;

    SELECT COALESCE(ARRAY(
      SELECT (val)::UUID
      FROM jsonb_array_elements_text(COALESCE(v_item->'modifier_option_ids', '[]'::jsonb)) AS val
    ), '{}'::UUID[])
    INTO v_mod_ids;

    SELECT COALESCE(SUM(mo.price), 0.00) INTO v_mod_total
    FROM public.modifier_options mo
    WHERE mo.id = ANY(v_mod_ids);

    v_line_total := ROUND((v_unit_price + v_mod_total) * v_qty, 2);
    v_subtotal := v_subtotal + v_line_total;

    INSERT INTO public.order_items (
      order_id, menu_item_id, variant_id, item_name_snapshot, variant_name_snapshot,
      unit_price_snapshot, modifiers_unit_total, quantity, line_total, special_instructions
    )
    VALUES (
      v_order_id, v_menu_item.id, v_variant_id, v_menu_item.name, v_variant_name,
      v_unit_price, v_mod_total, v_qty, v_line_total,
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
        order_item_id, modifier_group_id, modifier_option_id,
        group_name_snapshot, option_name_snapshot, price_snapshot
      )
      VALUES (v_order_item_id, v_mo.group_id, v_mo.id, v_mo.group_name, v_mo.name, v_mo.price);
    END LOOP;
  END LOOP;

  v_tax_amount := ROUND(v_subtotal * v_outlet.tax_percentage / 100.0, 2);
  IF v_outlet.service_charge_enabled THEN
    v_service_amount := ROUND(v_subtotal * v_outlet.service_charge_percentage / 100.0, 2);
  END IF;
  v_total_amount := v_subtotal + v_tax_amount + v_service_amount;

  UPDATE public.orders
  SET subtotal = v_subtotal, tax_amount = v_tax_amount,
      service_charge_amount = v_service_amount, total_amount = v_total_amount
  WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_token', v_order_token,
    'order_number', v_order_number,
    'total_amount', v_total_amount,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_pos_order(UUID, TEXT, UUID, TEXT, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_pos_order(UUID, TEXT, UUID, TEXT, TEXT, TEXT, JSONB, TEXT) TO authenticated;
