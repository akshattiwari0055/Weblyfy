-- Fix: avoid reading unassigned RECORD v_discount in issue_order_invoice

CREATE OR REPLACE FUNCTION public.issue_order_invoice(
  p_order_id UUID,
  p_discount_rule_id UUID DEFAULT NULL,
  p_coupon_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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
