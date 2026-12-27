-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 15
-- Inventory Management, Recipes/BOM, AI Insights Logs, Central Notifications & Indexes
-- ============================================================================

-- 1. Inventory Categories
CREATE TABLE IF NOT EXISTS public.inventory_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, name)
);

-- 2. Inventory Suppliers
CREATE TABLE IF NOT EXISTS public.inventory_suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  gstin TEXT,
  payment_terms TEXT DEFAULT 'Net 15',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Inventory Items (Outlet-scoped within Organisation)
CREATE TABLE IF NOT EXISTS public.inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.inventory_categories(id) ON DELETE SET NULL,
  preferred_supplier_id UUID REFERENCES public.inventory_suppliers(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  sku TEXT NOT NULL,
  barcode TEXT,
  description TEXT,
  image_url TEXT,
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'g', 'l', 'ml', 'pcs', 'pkt', 'box')),
  purchase_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (purchase_price >= 0),
  average_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (average_cost >= 0),
  current_stock NUMERIC(14,3) NOT NULL DEFAULT 0,
  min_stock NUMERIC(14,3) NOT NULL DEFAULT 0,
  max_stock NUMERIC(14,3) NOT NULL DEFAULT 0,
  reorder_level NUMERIC(14,3) NOT NULL DEFAULT 0,
  track_expiry BOOLEAN NOT NULL DEFAULT false,
  nearest_expiry_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (outlet_id, sku)
);

-- 4. Inventory Settings (Per Organisation)
CREATE TABLE IF NOT EXISTS public.inventory_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL UNIQUE REFERENCES public.organisations(id) ON DELETE CASCADE,
  deduction_policy TEXT NOT NULL DEFAULT 'on_fulfilment' CHECK (deduction_policy IN ('on_acceptance', 'on_fulfilment')),
  wastage_approval_threshold NUMERIC(12,2) NOT NULL DEFAULT 1000,
  low_stock_alerts_enabled BOOLEAN NOT NULL DEFAULT true,
  expiry_alert_days INTEGER NOT NULL DEFAULT 7,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Purchase Orders
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.inventory_suppliers(id) ON DELETE RESTRICT,
  po_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_approval', 'approved', 'ordered', 'partially_received', 'received', 'closed', 'cancelled')
  ),
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  expected_delivery_date DATE,
  supplier_invoice_number TEXT,
  notes TEXT,
  cancellation_reason TEXT,
  created_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, po_number)
);

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  quantity_ordered NUMERIC(14,3) NOT NULL CHECK (quantity_ordered > 0),
  quantity_received NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(12,2) NOT NULL DEFAULT 0
);

-- 6. Goods Received Notes (GRN)
CREATE TABLE IF NOT EXISTS public.goods_received_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE RESTRICT,
  grn_number TEXT NOT NULL,
  supplier_invoice_number TEXT,
  received_by UUID REFERENCES auth.users(id),
  notes TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, grn_number)
);

CREATE TABLE IF NOT EXISTS public.goods_received_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grn_id UUID NOT NULL REFERENCES public.goods_received_notes(id) ON DELETE CASCADE,
  purchase_order_item_id UUID NOT NULL REFERENCES public.purchase_order_items(id) ON DELETE RESTRICT,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  quantity_accepted NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (quantity_accepted >= 0),
  quantity_damaged NUMERIC(14,3) NOT NULL DEFAULT 0 CHECK (quantity_damaged >= 0),
  batch_number TEXT,
  expiry_date DATE
);

-- 7. Immutable Stock Movements Ledger
CREATE TABLE IF NOT EXISTS public.inventory_stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  movement_type TEXT NOT NULL CHECK (
    movement_type IN (
      'purchase_received', 'recipe_consumption', 'wastage', 'manual_adjustment',
      'outlet_transfer', 'customer_return', 'supplier_return', 'correction'
    )
  ),
  quantity_delta NUMERIC(14,3) NOT NULL,
  previous_stock NUMERIC(14,3) NOT NULL,
  new_stock NUMERIC(14,3) NOT NULL,
  reference_type TEXT,
  reference_id TEXT,
  idempotency_key TEXT UNIQUE,
  reason TEXT NOT NULL,
  actor_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Recipes / BOM linked to Menu Items
CREATE TABLE IF NOT EXISTS public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  yield_quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  estimated_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id UUID NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'g', 'l', 'ml', 'pcs', 'pkt', 'box'))
);

-- 9. Wastage Logs
CREATE TABLE IF NOT EXISTS public.inventory_wastage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0),
  estimated_loss NUMERIC(12,2) NOT NULL DEFAULT 0,
  wastage_type TEXT NOT NULL CHECK (wastage_type IN ('spoiled', 'expired', 'kitchen_wastage', 'damaged')),
  reason TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  recorded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Outlet Stock Transfers
CREATE TABLE IF NOT EXISTS public.inventory_stock_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  source_outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE RESTRICT,
  destination_outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE RESTRICT,
  transfer_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'dispatched', 'received', 'cancelled')),
  notes TEXT,
  requested_by UUID REFERENCES auth.users(id),
  approved_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, transfer_number),
  CHECK (source_outlet_id <> destination_outlet_id)
);

CREATE TABLE IF NOT EXISTS public.inventory_stock_transfer_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id UUID NOT NULL REFERENCES public.inventory_stock_transfers(id) ON DELETE CASCADE,
  source_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  destination_item_id UUID REFERENCES public.inventory_items(id) ON DELETE SET NULL,
  quantity_requested NUMERIC(14,3) NOT NULL CHECK (quantity_requested > 0),
  quantity_received NUMERIC(14,3) NOT NULL DEFAULT 0
);

-- 11. Stock Counts (Physical Audit)
CREATE TABLE IF NOT EXISTS public.inventory_stock_counts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  count_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'completed')),
  counted_by UUID REFERENCES auth.users(id),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organisation_id, count_number)
);

CREATE TABLE IF NOT EXISTS public.inventory_stock_count_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_count_id UUID NOT NULL REFERENCES public.inventory_stock_counts(id) ON DELETE CASCADE,
  inventory_item_id UUID NOT NULL REFERENCES public.inventory_items(id) ON DELETE RESTRICT,
  expected_stock NUMERIC(14,3) NOT NULL,
  counted_stock NUMERIC(14,3) NOT NULL,
  variance NUMERIC(14,3) NOT NULL
);

-- 12. AI Insights History Logs
CREATE TABLE IF NOT EXISTS public.ai_insights_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL CHECK (insight_type IN ('sales_forecast', 'demand_forecast', 'menu_intelligence', 'customer_intelligence', 'anomaly_detection')),
  provider TEXT NOT NULL DEFAULT 'rules_fallback',
  source_period TEXT NOT NULL,
  confidence_level TEXT NOT NULL DEFAULT 'medium',
  summary TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  generated_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Central Notification Enhancements
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS organisation_id UUID REFERENCES public.organisations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS outlet_id UUID REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal';

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email_orders BOOLEAN NOT NULL DEFAULT true,
  email_inventory_alerts BOOLEAN NOT NULL DEFAULT true,
  email_billing_alerts BOOLEAN NOT NULL DEFAULT true,
  email_ai_insights BOOLEAN NOT NULL DEFAULT false,
  in_app_realtime BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_inventory_items_org_outlet ON public.inventory_items(organisation_id, outlet_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_org_outlet_date ON public.inventory_stock_movements(organisation_id, outlet_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_po_org_status ON public.purchase_orders(organisation_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_recipes_org_menu ON public.recipes(organisation_id, menu_item_id);
CREATE INDEX IF NOT EXISTS idx_ai_insights_org_date ON public.ai_insights_logs(organisation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_org_outlet_created ON public.orders(organisation_id, outlet_id, created_at DESC);

-- 15. Atomic Stock Movement RPC (Row-locked + Idempotent)
CREATE OR REPLACE FUNCTION public.post_inventory_movement(
  p_organisation_id UUID,
  p_outlet_id UUID,
  p_inventory_item_id UUID,
  p_movement_type TEXT,
  p_quantity_delta NUMERIC,
  p_reason TEXT,
  p_reference_type TEXT DEFAULT NULL,
  p_reference_id TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing RECORD;
  v_item RECORD;
  v_new_stock NUMERIC;
  v_mov_id UUID;
BEGIN
  IF p_idempotency_key IS NOT NULL THEN
    SELECT id, new_stock INTO v_existing
    FROM public.inventory_stock_movements
    WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object('movement_id', v_existing.id, 'new_stock', v_existing.new_stock, 'deduplicated', true);
    END IF;
  END IF;

  SELECT id, current_stock INTO v_item
  FROM public.inventory_items
  WHERE id = p_inventory_item_id
    AND organisation_id = p_organisation_id
    AND outlet_id = p_outlet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item not found for this outlet.';
  END IF;

  v_new_stock := v_item.current_stock + p_quantity_delta;
  IF v_new_stock < 0 AND p_movement_type IN ('outlet_transfer', 'supplier_return') THEN
    RAISE EXCEPTION 'Insufficient stock for this operation.';
  END IF;

  UPDATE public.inventory_items
  SET current_stock = GREATEST(0, v_new_stock), updated_at = now()
  WHERE id = v_item.id;

  INSERT INTO public.inventory_stock_movements (
    organisation_id, outlet_id, inventory_item_id, movement_type,
    quantity_delta, previous_stock, new_stock, reference_type, reference_id,
    idempotency_key, reason, actor_id
  ) VALUES (
    p_organisation_id, p_outlet_id, p_inventory_item_id, p_movement_type,
    p_quantity_delta, v_item.current_stock, GREATEST(0, v_new_stock),
    p_reference_type, p_reference_id, p_idempotency_key, p_reason, auth.uid()
  )
  RETURNING id INTO v_mov_id;

  RETURN jsonb_build_object('movement_id', v_mov_id, 'new_stock', GREATEST(0, v_new_stock), 'deduplicated', false);
END;
$$;

-- 16. Enable RLS & Tenant Isolation Policies
ALTER TABLE public.inventory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goods_received_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goods_received_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_wastage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_stock_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_stock_transfer_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_stock_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_stock_count_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_insights_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'inventory_categories', 'inventory_suppliers', 'inventory_items',
      'inventory_settings', 'purchase_orders', 'goods_received_notes',
      'inventory_stock_movements', 'recipes', 'inventory_wastage_logs',
      'inventory_stock_transfers', 'inventory_stock_counts', 'ai_insights_logs'
    ])
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "tenant_member_access" ON public.%I;', tbl);
    EXECUTE format(
      'CREATE POLICY "tenant_member_access" ON public.%I FOR ALL USING (public.is_org_member(organisation_id) OR public.is_platform_admin()) WITH CHECK (public.is_org_member(organisation_id) OR public.is_platform_admin());',
      tbl
    );
  END LOOP;
END $$;

DROP POLICY IF EXISTS "po_items_access" ON public.purchase_order_items;
CREATE POLICY "po_items_access" ON public.purchase_order_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.purchase_orders po WHERE po.id = purchase_order_id AND (public.is_org_member(po.organisation_id) OR public.is_platform_admin())));

DROP POLICY IF EXISTS "grn_items_access" ON public.goods_received_items;
CREATE POLICY "grn_items_access" ON public.goods_received_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.goods_received_notes g WHERE g.id = grn_id AND (public.is_org_member(g.organisation_id) OR public.is_platform_admin())));

DROP POLICY IF EXISTS "recipe_ing_access" ON public.recipe_ingredients;
CREATE POLICY "recipe_ing_access" ON public.recipe_ingredients FOR ALL
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (public.is_org_member(r.organisation_id) OR public.is_platform_admin())));

DROP POLICY IF EXISTS "transfer_items_access" ON public.inventory_stock_transfer_items;
CREATE POLICY "transfer_items_access" ON public.inventory_stock_transfer_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.inventory_stock_transfers t WHERE t.id = transfer_id AND (public.is_org_member(t.organisation_id) OR public.is_platform_admin())));

DROP POLICY IF EXISTS "count_items_access" ON public.inventory_stock_count_items;
CREATE POLICY "count_items_access" ON public.inventory_stock_count_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.inventory_stock_counts c WHERE c.id = stock_count_id AND (public.is_org_member(c.organisation_id) OR public.is_platform_admin())));

DROP POLICY IF EXISTS "notif_pref_self" ON public.notification_preferences;
CREATE POLICY "notif_pref_self" ON public.notification_preferences FOR ALL
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
