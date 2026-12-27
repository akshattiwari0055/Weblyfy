-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 07: FLOOR MANAGEMENT & QR CODE SYSTEM
-- Migration: 20261227000007_floor_qr_management.sql
-- ============================================================================

CREATE TYPE public.table_shape AS ENUM (
  'square',
  'rectangle',
  'circle',
  'long_table'
);

CREATE TYPE public.table_operational_status AS ENUM (
  'available',
  'occupied',
  'reserved',
  'cleaning',
  'out_of_service'
);

-- ----------------------------------------------------------------------------
-- 1. DINING SECTIONS
-- ----------------------------------------------------------------------------

CREATE TABLE public.dining_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  description TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_section_outlet_name UNIQUE (outlet_id, name)
);

CREATE INDEX idx_dining_sections_outlet ON public.dining_sections(outlet_id, display_order);

CREATE TRIGGER set_dining_sections_updated_at
  BEFORE UPDATE ON public.dining_sections
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. RESTAURANT TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE public.restaurant_tables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  section_id UUID NOT NULL REFERENCES public.dining_sections(id) ON DELETE RESTRICT,
  table_number TEXT NOT NULL CHECK (char_length(trim(table_number)) >= 1),
  capacity INTEGER NOT NULL DEFAULT 4 CHECK (capacity BETWEEN 1 AND 50),
  shape public.table_shape NOT NULL DEFAULT 'square',
  status public.table_operational_status NOT NULL DEFAULT 'available',
  is_active BOOLEAN NOT NULL DEFAULT true,
  pos_x INTEGER NOT NULL DEFAULT 40,
  pos_y INTEGER NOT NULL DEFAULT 40,
  width INTEGER NOT NULL DEFAULT 88 CHECK (width BETWEEN 48 AND 400),
  height INTEGER NOT NULL DEFAULT 88 CHECK (height BETWEEN 48 AND 400),
  rotation INTEGER NOT NULL DEFAULT 0 CHECK (rotation BETWEEN 0 AND 359),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_table_outlet_number UNIQUE (outlet_id, table_number)
);

CREATE INDEX idx_restaurant_tables_outlet ON public.restaurant_tables(outlet_id);
CREATE INDEX idx_restaurant_tables_section ON public.restaurant_tables(section_id);

CREATE TRIGGER set_restaurant_tables_updated_at
  BEFORE UPDATE ON public.restaurant_tables
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. TABLE QR TOKENS (Cryptographically random, revocable)
-- ----------------------------------------------------------------------------

CREATE TABLE public.table_qr_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_active_table_qr_token
  ON public.table_qr_tokens(table_id)
  WHERE is_active = true;

CREATE INDEX idx_table_qr_tokens_outlet ON public.table_qr_tokens(outlet_id);

CREATE TRIGGER set_table_qr_tokens_updated_at
  BEFORE UPDATE ON public.table_qr_tokens
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Automatically mint a secure QR token when a table is created
CREATE OR REPLACE FUNCTION public.init_table_qr_token()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.table_qr_tokens (organisation_id, outlet_id, table_id)
  VALUES (NEW.organisation_id, NEW.outlet_id, NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_init_table_qr_token
  AFTER INSERT ON public.restaurant_tables
  FOR EACH ROW
  EXECUTE FUNCTION public.init_table_qr_token();

-- ----------------------------------------------------------------------------
-- 4. FLOOR LAYOUTS & TABLE STATUS HISTORY
-- ----------------------------------------------------------------------------

CREATE TABLE public.floor_layouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL UNIQUE REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  canvas_width INTEGER NOT NULL DEFAULT 1100,
  canvas_height INTEGER NOT NULL DEFAULT 680,
  grid_size INTEGER NOT NULL DEFAULT 20,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_floor_layouts_updated_at
  BEFORE UPDATE ON public.floor_layouts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE public.table_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  from_status public.table_operational_status,
  to_status public.table_operational_status NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_table_status_history_table ON public.table_status_history(table_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. RLS POLICIES
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_table_member(p_table_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_tables t
    INNER JOIN public.memberships m ON m.organisation_id = t.organisation_id
    WHERE t.id = p_table_id AND m.user_id = auth.uid() AND m.status = 'active'
  );
$$;

REVOKE ALL ON FUNCTION public.is_table_member(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_table_member(UUID) TO authenticated;

ALTER TABLE public.dining_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_qr_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.floor_layouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_status_history ENABLE ROW LEVEL SECURITY;

-- dining_sections
CREATE POLICY "dining_sections_select" ON public.dining_sections FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "dining_sections_mutate" ON public.dining_sections FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- restaurant_tables
CREATE POLICY "restaurant_tables_select" ON public.restaurant_tables FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "restaurant_tables_insert_delete" ON public.restaurant_tables FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "restaurant_tables_delete" ON public.restaurant_tables FOR DELETE TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

CREATE POLICY "restaurant_tables_update_staff" ON public.restaurant_tables FOR UPDATE TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','waiter','cashier']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager','waiter','cashier']::public.organisation_role[]));

-- table_qr_tokens
CREATE POLICY "table_qr_tokens_select" ON public.table_qr_tokens FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "table_qr_tokens_mutate" ON public.table_qr_tokens FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- floor_layouts
CREATE POLICY "floor_layouts_select" ON public.floor_layouts FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "floor_layouts_mutate" ON public.floor_layouts FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- table_status_history
CREATE POLICY "table_status_history_select" ON public.table_status_history FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_table_member(table_id));

CREATE POLICY "table_status_history_insert" ON public.table_status_history FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin() OR public.is_table_member(table_id));

-- ----------------------------------------------------------------------------
-- 6. SAFE PUBLIC QR RESOLUTION FUNCTION (Exposes no internal IDs)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.resolve_table_qr(p_token TEXT)
RETURNS TABLE (
  organisation_name TEXT,
  outlet_name TEXT,
  outlet_city TEXT,
  section_name TEXT,
  table_number TEXT,
  capacity INTEGER,
  table_status public.table_operational_status
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.name AS organisation_name,
    ro.name AS outlet_name,
    ro.city AS outlet_city,
    ds.name AS section_name,
    rt.table_number,
    rt.capacity,
    rt.status AS table_status
  FROM public.table_qr_tokens qt
  INNER JOIN public.restaurant_tables rt ON rt.id = qt.table_id
  INNER JOIN public.dining_sections ds ON ds.id = rt.section_id
  INNER JOIN public.restaurant_outlets ro ON ro.id = qt.outlet_id
  INNER JOIN public.organisations o ON o.id = qt.organisation_id
  WHERE qt.token = p_token
    AND qt.is_active = true
    AND rt.is_active = true
    AND ds.is_active = true
    AND ro.status = 'active'
    AND o.status = 'approved'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_table_qr(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_table_qr(TEXT) TO anon, authenticated;
