-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 12: BILLING, POS & PAYMENTS SYSTEM
-- Migration: 20261227000012_billing_pos_payments.sql
-- ============================================================================

-- 1. Extend orders for Takeaway / Delivery POS orders & outlet_settings for GST
ALTER TABLE public.orders
  ALTER COLUMN table_id DROP NOT NULL;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_type TEXT NOT NULL DEFAULT 'dine_in'
    CHECK (order_type IN ('dine_in', 'takeaway', 'delivery'));

ALTER TABLE public.outlet_settings
  ADD COLUMN IF NOT EXISTS tax_inclusive BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS gst_mode TEXT NOT NULL DEFAULT 'cgst_sgst'
    CHECK (gst_mode IN ('cgst_sgst', 'igst', 'exempt')),
  ADD COLUMN IF NOT EXISTS gstin TEXT,
  ADD COLUMN IF NOT EXISTS legal_billing_name TEXT,
  ADD COLUMN IF NOT EXISTS billing_state TEXT,
  ADD COLUMN IF NOT EXISTS billing_address TEXT,
  ADD COLUMN IF NOT EXISTS invoice_prefix TEXT NOT NULL DEFAULT 'INV',
  ADD COLUMN IF NOT EXISTS invoice_sequence INTEGER NOT NULL DEFAULT 1000;

-- 2. Discount Rules & Coupons
CREATE TABLE IF NOT EXISTS public.discount_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  coupon_code TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  scope TEXT NOT NULL DEFAULT 'order' CHECK (scope IN ('order', 'item', 'category')),
  discount_value NUMERIC(10,2) NOT NULL CHECK (discount_value > 0),
  minimum_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (minimum_order_amount >= 0),
  maximum_discount NUMERIC(10,2) CHECK (maximum_discount IS NULL OR maximum_discount >= 0),
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  usage_count INTEGER NOT NULL DEFAULT 0,
  requires_manager_approval BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_discount_org_coupon
  ON public.discount_rules(organisation_id, upper(coupon_code))
  WHERE coupon_code IS NOT NULL;

CREATE TRIGGER set_discount_rules_updated_at
  BEFORE UPDATE ON public.discount_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3. Invoices & Invoice Line Items (Immutable Snapshots)
CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
  public_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  invoice_number TEXT NOT NULL,
  invoice_status TEXT NOT NULL DEFAULT 'issued'
    CHECK (invoice_status IN ('draft', 'issued', 'partially_paid', 'paid', 'refunded', 'void')),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  discount_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  taxable_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  cgst_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  sgst_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  igst_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  tax_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  service_charge NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  grand_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  amount_paid NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  amount_due NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  currency TEXT NOT NULL DEFAULT 'INR',
  customer_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  outlet_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  tax_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  discount_snapshot JSONB,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_invoice_outlet_number UNIQUE (outlet_id, invoice_number)
);

CREATE INDEX IF NOT EXISTS idx_invoices_outlet_issued
  ON public.invoices(outlet_id, issued_at DESC);

CREATE TRIGGER set_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE SET NULL,
  item_snapshot JSONB NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL,
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  taxable_amount NUMERIC(12,2) NOT NULL,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(12,2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON public.invoice_items(invoice_id);

-- 4. Payments, Gateway Events & Refunds
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  payment_method TEXT NOT NULL
    CHECK (payment_method IN ('cash', 'upi', 'card', 'bank_transfer', 'gateway', 'other')),
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_status TEXT NOT NULL DEFAULT 'completed'
    CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  provider TEXT NOT NULL DEFAULT 'manual' CHECK (provider IN ('manual', 'razorpay')),
  provider_order_id TEXT,
  provider_payment_id TEXT,
  idempotency_key TEXT NOT NULL,
  split_label TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_payment_invoice_idempotency UNIQUE (invoice_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_payments_outlet_created
  ON public.payments(outlet_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.payment_gateway_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processing_status TEXT NOT NULL DEFAULT 'processed',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE RESTRICT,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) >= 3),
  refund_status TEXT NOT NULL DEFAULT 'requested'
    CHECK (refund_status IN ('requested', 'approved', 'processing', 'completed', 'rejected', 'failed')),
  requested_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  provider_refund_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_refunds_outlet_status
  ON public.refunds(outlet_id, refund_status, created_at DESC);

-- 5. Cash Register Sessions & Movements
CREATE TABLE IF NOT EXISTS public.cash_register_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  opened_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  closed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  opening_balance NUMERIC(12,2) NOT NULL DEFAULT 0.00 CHECK (opening_balance >= 0),
  closing_balance NUMERIC(12,2),
  expected_balance NUMERIC(12,2),
  difference NUMERIC(12,2),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_open_cash_register_per_outlet
  ON public.cash_register_sessions(outlet_id)
  WHERE status = 'open';

CREATE TABLE IF NOT EXISTS public.cash_register_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  register_session_id UUID NOT NULL REFERENCES public.cash_register_sessions(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('cash_sale', 'cash_in', 'cash_out', 'cash_refund')),
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  reason TEXT NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. POS Held Carts
CREATE TABLE IF NOT EXISTS public.pos_held_carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID REFERENCES public.restaurant_tables(id) ON DELETE SET NULL,
  label TEXT NOT NULL,
  order_type TEXT NOT NULL DEFAULT 'dine_in',
  cart_payload JSONB NOT NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Strict RLS Policies
ALTER TABLE public.discount_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_gateway_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_register_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_register_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_held_carts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "discount_rules_select" ON public.discount_rules FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "discount_rules_mutate" ON public.discount_rules FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[])
  );

CREATE POLICY "invoices_select" ON public.invoices FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "invoice_items_select" ON public.invoice_items FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id AND public.is_outlet_member(i.outlet_id))
  );

CREATE POLICY "payments_select" ON public.payments FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "refunds_select" ON public.refunds FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "refunds_insert" ON public.refunds FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
  );

CREATE POLICY "cash_register_sessions_all" ON public.cash_register_sessions FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
  );

CREATE POLICY "cash_register_movements_all" ON public.cash_register_movements FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.cash_register_sessions crs
      WHERE crs.id = register_session_id
        AND public.has_outlet_role(crs.outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.cash_register_sessions crs
      WHERE crs.id = register_session_id
        AND public.has_outlet_role(crs.outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
    )
  );

CREATE POLICY "pos_held_carts_all" ON public.pos_held_carts FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
  )
  WITH CHECK (
    public.is_platform_admin()
    OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[])
  );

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
SET search_path = public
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

-- 9. Atomic Invoice Issuance RPC (concurrency-safe numbering, GST, discounts)
CREATE OR REPLACE FUNCTION public.issue_order_invoice(
  p_order_id UUID,
  p_discount_rule_id UUID DEFAULT NULL,
  p_coupon_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_order RECORD;
  v_existing RECORD;
  v_settings RECORD;
  v_outlet RECORD;
  v_org RECORD;
  v_discount RECORD;
  v_discount_id UUID := NULL;
  v_discount_name TEXT := NULL;
  v_next_seq INTEGER;
  v_inv_number TEXT;
  v_inv_id UUID;
  v_pub_token TEXT;
  v_subtotal NUMERIC(12,2);
  v_discount_amt NUMERIC(12,2) := 0.00;
  v_taxable NUMERIC(12,2);
  v_tax_rate NUMERIC(5,2);
  v_tax_total NUMERIC(12,2) := 0.00;
  v_cgst NUMERIC(12,2) := 0.00;
  v_sgst NUMERIC(12,2) := 0.00;
  v_igst NUMERIC(12,2) := 0.00;
  v_service_chg NUMERIC(12,2) := 0.00;
  v_grand_total NUMERIC(12,2);
  v_oi RECORD;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;

  IF NOT (public.is_platform_admin() OR public.has_outlet_role(
    v_order.outlet_id,
    ARRAY['hotel_owner','restaurant_owner','restaurant_manager','cashier']::public.organisation_role[]
  )) THEN
    RAISE EXCEPTION 'You do not have billing permission for this outlet';
  END IF;

  -- Return existing invoice if already issued (prevents duplicate invoices)
  SELECT * INTO v_existing FROM public.invoices WHERE order_id = p_order_id LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'invoice_id', v_existing.id,
      'invoice_number', v_existing.invoice_number,
      'public_token', v_existing.public_token,
      'grand_total', v_existing.grand_total,
      'duplicate', true
    );
  END IF;

  SELECT * INTO v_outlet FROM public.restaurant_outlets WHERE id = v_order.outlet_id;
  SELECT * INTO v_org FROM public.organisations WHERE id = v_order.organisation_id;

  -- Lock outlet_settings row for concurrency-safe invoice numbering
  INSERT INTO public.outlet_settings (outlet_id) VALUES (v_order.outlet_id) ON CONFLICT (outlet_id) DO NOTHING;
  SELECT * INTO v_settings FROM public.outlet_settings WHERE outlet_id = v_order.outlet_id FOR UPDATE;

  v_next_seq := COALESCE(v_settings.invoice_sequence, 1000) + 1;
  UPDATE public.outlet_settings SET invoice_sequence = v_next_seq WHERE outlet_id = v_order.outlet_id;

  v_inv_number := COALESCE(NULLIF(trim(v_settings.invoice_prefix), ''), 'INV') || '-' || v_next_seq;
  v_subtotal := v_order.subtotal;

  -- Validate optional discount rule or coupon
  IF p_discount_rule_id IS NOT NULL OR NULLIF(trim(COALESCE(p_coupon_code, '')), '') IS NOT NULL THEN
    SELECT * INTO v_discount
    FROM public.discount_rules
    WHERE organisation_id = v_order.organisation_id
      AND (outlet_id IS NULL OR outlet_id = v_order.outlet_id)
      AND status = 'active'
      AND (
        (p_discount_rule_id IS NOT NULL AND id = p_discount_rule_id)
        OR (p_coupon_code IS NOT NULL AND upper(coupon_code) = upper(trim(p_coupon_code)))
      )
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid or inactive discount/coupon';
    END IF;

    IF v_subtotal < v_discount.minimum_order_amount THEN
      RAISE EXCEPTION 'Minimum order amount of % required for this discount', v_discount.minimum_order_amount;
    END IF;

    IF v_discount.usage_limit IS NOT NULL AND v_discount.usage_count >= v_discount.usage_limit THEN
      RAISE EXCEPTION 'Discount usage limit reached';
    END IF;

    IF v_discount.discount_type = 'percentage' THEN
      v_discount_amt := ROUND(v_subtotal * v_discount.discount_value / 100.0, 2);
    ELSE
      v_discount_amt := LEAST(v_subtotal, v_discount.discount_value);
    END IF;

    IF v_discount.maximum_discount IS NOT NULL THEN
      v_discount_amt := LEAST(v_discount_amt, v_discount.maximum_discount);
    END IF;

    v_discount_id := v_discount.id;
    v_discount_name := v_discount.name;
    UPDATE public.discount_rules SET usage_count = usage_count + 1 WHERE id = v_discount.id;
  END IF;

  v_tax_rate := CASE WHEN v_settings.gst_mode = 'exempt' THEN 0.00 ELSE COALESCE(v_settings.tax_percentage, 5.00) END;

  IF v_settings.tax_inclusive AND v_tax_rate > 0 THEN
    v_taxable := ROUND((v_subtotal - v_discount_amt) / (1.0 + v_tax_rate / 100.0), 2);
    v_tax_total := (v_subtotal - v_discount_amt) - v_taxable;
  ELSE
    v_taxable := GREATEST(0.00, v_subtotal - v_discount_amt);
    v_tax_total := ROUND(v_taxable * v_tax_rate / 100.0, 2);
  END IF;

  IF v_settings.gst_mode = 'igst' THEN
    v_igst := v_tax_total;
  ELSIF v_settings.gst_mode = 'cgst_sgst' THEN
    v_cgst := ROUND(v_tax_total / 2.0, 2);
    v_sgst := v_tax_total - v_cgst;
  END IF;

  IF v_settings.service_charge_enabled THEN
    v_service_chg := ROUND(v_taxable * COALESCE(v_settings.service_charge_percentage, 0.00) / 100.0, 2);
  END IF;

  v_grand_total := v_taxable + v_tax_total + v_service_chg;

  INSERT INTO public.invoices (
    organisation_id, outlet_id, order_id, invoice_number, invoice_status,
    subtotal, discount_total, taxable_total, cgst_amount, sgst_amount, igst_amount,
    tax_total, service_charge, grand_total, amount_paid, amount_due, currency,
    customer_snapshot, outlet_snapshot, tax_snapshot, discount_snapshot, created_by
  )
  VALUES (
    v_order.organisation_id, v_order.outlet_id, v_order.id, v_inv_number, 'issued',
    v_subtotal, v_discount_amt, v_taxable, v_cgst, v_sgst, v_igst,
    v_tax_total, v_service_chg, v_grand_total, 0.00, v_grand_total, v_order.currency,
    jsonb_build_object('name', v_order.customer_name, 'phone', v_order.customer_phone),
    jsonb_build_object(
      'organisation_name', v_org.name,
      'legal_name', COALESCE(v_settings.legal_billing_name, v_org.legal_name, v_org.name),
      'outlet_name', v_outlet.name,
      'address', COALESCE(v_settings.billing_address, v_outlet.address),
      'state', COALESCE(v_settings.billing_state, v_outlet.state),
      'gstin', COALESCE(v_settings.gstin, v_org.gst_number),
      'phone', v_outlet.phone
    ),
    jsonb_build_object(
      'gst_mode', v_settings.gst_mode,
      'tax_inclusive', v_settings.tax_inclusive,
      'tax_label', v_settings.tax_label,
      'tax_percentage', v_tax_rate,
      'service_charge_percentage', v_settings.service_charge_percentage
    ),
    CASE WHEN v_discount_id IS NOT NULL THEN jsonb_build_object('id', v_discount_id, 'name', v_discount_name, 'amount', v_discount_amt) ELSE NULL END,
    v_actor
  )
  RETURNING id, public_token INTO v_inv_id, v_pub_token;

  FOR v_oi IN SELECT * FROM public.order_items WHERE order_id = v_order.id
  LOOP
    INSERT INTO public.invoice_items (
      invoice_id, order_item_id, item_snapshot, quantity, unit_price,
      discount_amount, taxable_amount, tax_rate, tax_amount, total_amount
    )
    VALUES (
      v_inv_id, v_oi.id,
      jsonb_build_object('name', v_oi.item_name_snapshot, 'variant', v_oi.variant_name_snapshot),
      v_oi.quantity, v_oi.unit_price_snapshot, 0.00,
      v_oi.line_total, v_tax_rate,
      ROUND(v_oi.line_total * v_tax_rate / 100.0, 2),
      v_oi.line_total + ROUND(v_oi.line_total * v_tax_rate / 100.0, 2)
    );
  END LOOP;

  RETURN jsonb_build_object(
    'invoice_id', v_inv_id,
    'invoice_number', v_inv_number,
    'public_token', v_pub_token,
    'grand_total', v_grand_total,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.issue_order_invoice(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_order_invoice(UUID, UUID, TEXT) TO authenticated;

-- 10. Atomic Payment Recording RPC (prevents over-allocation, closes session on full settlement)
CREATE OR REPLACE FUNCTION public.record_invoice_payment(
  p_invoice_id UUID,
  p_payment_method TEXT,
  p_amount NUMERIC,
  p_idempotency_key TEXT,
  p_provider TEXT DEFAULT 'manual',
  p_provider_order_id TEXT DEFAULT NULL,
  p_provider_payment_id TEXT DEFAULT NULL,
  p_split_label TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_inv RECORD;
  v_existing RECORD;
  v_pay_id UUID;
  v_new_paid NUMERIC(12,2);
  v_new_due NUMERIC(12,2);
  v_new_status TEXT;
  v_reg_id UUID;
  v_table_id UUID;
  v_session_id UUID;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  SELECT * INTO v_inv FROM public.invoices WHERE id = p_invoice_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found'; END IF;

  -- Idempotency check
  SELECT * INTO v_existing FROM public.payments
  WHERE invoice_id = p_invoice_id AND idempotency_key = trim(p_idempotency_key)
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('payment_id', v_existing.id, 'amount_due', v_inv.amount_due, 'duplicate', true);
  END IF;

  IF v_inv.invoice_status IN ('paid', 'void', 'refunded') THEN
    RAISE EXCEPTION 'Invoice is already %', v_inv.invoice_status;
  END IF;

  IF p_amount > v_inv.amount_due THEN
    RAISE EXCEPTION 'Payment amount (%) exceeds remaining balance (%)', p_amount, v_inv.amount_due;
  END IF;

  INSERT INTO public.payments (
    organisation_id, outlet_id, invoice_id, payment_method, amount, currency,
    payment_status, provider, provider_order_id, provider_payment_id,
    idempotency_key, split_label, created_by, paid_at
  )
  VALUES (
    v_inv.organisation_id, v_inv.outlet_id, v_inv.id, p_payment_method, ROUND(p_amount, 2), v_inv.currency,
    'completed', p_provider, p_provider_order_id, p_provider_payment_id,
    trim(p_idempotency_key), p_split_label, v_actor, NOW()
  )
  RETURNING id INTO v_pay_id;

  v_new_paid := v_inv.amount_paid + ROUND(p_amount, 2);
  v_new_due := GREATEST(0.00, v_inv.grand_total - v_new_paid);
  v_new_status := CASE WHEN v_new_due = 0 THEN 'paid' ELSE 'partially_paid' END;

  UPDATE public.invoices
  SET amount_paid = v_new_paid, amount_due = v_new_due, invoice_status = v_new_status
  WHERE id = v_inv.id;

  -- Record cash drawer movement if cash & register open
  IF p_payment_method = 'cash' THEN
    SELECT id INTO v_reg_id FROM public.cash_register_sessions
    WHERE outlet_id = v_inv.outlet_id AND status = 'open' LIMIT 1;

    IF v_reg_id IS NOT NULL THEN
      INSERT INTO public.cash_register_movements (register_session_id, movement_type, amount, reason, created_by)
      VALUES (v_reg_id, 'cash_sale', ROUND(p_amount, 2), 'Invoice ' || v_inv.invoice_number, v_actor);
    END IF;
  END IF;

  -- Complete order & close table session when fully paid
  IF v_new_due = 0 THEN
    UPDATE public.orders
    SET status = 'completed', completed_at = COALESCE(completed_at, NOW())
    WHERE id = v_inv.order_id
    RETURNING table_id, table_session_id INTO v_table_id, v_session_id;

    IF v_session_id IS NOT NULL THEN
      UPDATE public.table_sessions SET status = 'closed', closed_at = NOW() WHERE id = v_session_id;
    END IF;
    IF v_table_id IS NOT NULL THEN
      UPDATE public.restaurant_tables SET status = 'cleaning', version = version + 1 WHERE id = v_table_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'payment_id', v_pay_id,
    'amount_paid', v_new_paid,
    'amount_due', v_new_due,
    'invoice_status', v_new_status,
    'duplicate', false
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_invoice_payment(UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_invoice_payment(UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 11. Public Customer Bill RPC (safe token access, no internal IDs)
CREATE OR REPLACE FUNCTION public.get_public_bill_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'public_token', i.public_token,
    'invoice_number', i.invoice_number,
    'invoice_status', i.invoice_status,
    'subtotal', i.subtotal,
    'discount_total', i.discount_total,
    'taxable_total', i.taxable_total,
    'cgst_amount', i.cgst_amount,
    'sgst_amount', i.sgst_amount,
    'igst_amount', i.igst_amount,
    'tax_total', i.tax_total,
    'service_charge', i.service_charge,
    'grand_total', i.grand_total,
    'amount_paid', i.amount_paid,
    'amount_due', i.amount_due,
    'currency', i.currency,
    'outlet_snapshot', i.outlet_snapshot,
    'tax_snapshot', i.tax_snapshot,
    'issued_at', i.issued_at,
    'items', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'name', ii.item_snapshot->>'name',
          'variant', ii.item_snapshot->>'variant',
          'quantity', ii.quantity,
          'unit_price', ii.unit_price,
          'total_amount', ii.total_amount
        )
      ), '[]'::jsonb)
      FROM public.invoice_items ii WHERE ii.invoice_id = i.id
    ),
    'payments', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'method', p.payment_method,
          'amount', p.amount,
          'status', p.payment_status,
          'paid_at', p.paid_at
        ) ORDER BY p.created_at
      ), '[]'::jsonb)
      FROM public.payments p WHERE p.invoice_id = i.id AND p.payment_status = 'completed'
    )
  )
  FROM public.invoices i
  WHERE i.public_token = p_token
    AND i.invoice_status <> 'void'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_bill_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_bill_by_token(TEXT) TO anon, authenticated;
