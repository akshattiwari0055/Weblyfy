-- ============================================================================
-- WEBLYFY RESTAURANT OS — PART 06: RESTAURANT MENU MANAGEMENT SYSTEM
-- Migration: 20261227000006_menu_management.sql
-- ============================================================================

CREATE TYPE public.menu_type AS ENUM (
  'all_day',
  'breakfast',
  'lunch',
  'dinner',
  'beverages',
  'special',
  'custom'
);

CREATE TYPE public.menu_status AS ENUM (
  'draft',
  'published',
  'archived'
);

-- ----------------------------------------------------------------------------
-- 1. MENUS & OUTLET ASSIGNMENTS
-- ----------------------------------------------------------------------------

CREATE TABLE public.menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  description TEXT,
  menu_type public.menu_type NOT NULL DEFAULT 'all_day',
  status public.menu_status NOT NULL DEFAULT 'draft',
  display_order INTEGER NOT NULL DEFAULT 0,
  availability_schedule JSONB NOT NULL DEFAULT '{"days":[0,1,2,3,4,5,6],"start":"00:00","end":"23:59"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menus_org_id ON public.menus(organisation_id);
CREATE INDEX idx_menus_status ON public.menus(organisation_id, status);

CREATE TRIGGER set_menus_updated_at
  BEFORE UPDATE ON public.menus
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE public.outlet_menu_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  schedule_override JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_outlet_menu UNIQUE (outlet_id, menu_id)
);

CREATE INDEX idx_outlet_menu_assignments_menu ON public.outlet_menu_assignments(menu_id);
CREATE INDEX idx_outlet_menu_assignments_outlet ON public.outlet_menu_assignments(outlet_id);

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES & MENU ITEMS
-- ----------------------------------------------------------------------------

CREATE TABLE public.menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  description TEXT,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_categories_menu_id ON public.menu_categories(menu_id, display_order);

CREATE TRIGGER set_menu_categories_updated_at
  BEFORE UPDATE ON public.menu_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE public.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.menu_categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  short_description TEXT,
  detailed_description TEXT,
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  tags TEXT[] NOT NULL DEFAULT '{}',
  base_price NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (base_price >= 0),
  discounted_price NUMERIC(10,2) CHECK (discounted_price IS NULL OR discounted_price >= 0),
  tax_category TEXT NOT NULL DEFAULT 'standard_gst',
  use_variant_pricing BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  availability_status TEXT NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'out_of_stock', 'temporarily_unavailable')),
  availability_schedule JSONB,
  prep_time_minutes INTEGER DEFAULT 15 CHECK (prep_time_minutes IS NULL OR prep_time_minutes >= 0),
  calories INTEGER CHECK (calories IS NULL OR calories >= 0),
  serving_size TEXT,
  allergen_info TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_menu_items_menu_id ON public.menu_items(menu_id, category_id, display_order);
CREATE INDEX idx_menu_items_org_id ON public.menu_items(organisation_id);

CREATE TRIGGER set_menu_items_updated_at
  BEFORE UPDATE ON public.menu_items
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. VARIANTS, MODIFIER GROUPS, MODIFIER OPTIONS, OUTLET OVERRIDES
-- ----------------------------------------------------------------------------

CREATE TABLE public.menu_item_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  sku TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_variants_item_id ON public.menu_item_variants(item_id, display_order);

CREATE TABLE public.modifier_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  is_required BOOLEAN NOT NULL DEFAULT false,
  min_selections INTEGER NOT NULL DEFAULT 0 CHECK (min_selections >= 0),
  max_selections INTEGER NOT NULL DEFAULT 1 CHECK (max_selections >= 1),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_modifier_min_max CHECK (max_selections >= min_selections)
);

CREATE INDEX idx_modifier_groups_item_id ON public.modifier_groups(item_id, display_order);

CREATE TABLE public.modifier_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.modifier_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  price NUMERIC(10,2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_modifier_options_group_id ON public.modifier_options(group_id, display_order);

CREATE TABLE public.outlet_item_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  outlet_id UUID NOT NULL REFERENCES public.restaurant_outlets(id) ON DELETE CASCADE,
  item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  price_override NUMERIC(10,2) CHECK (price_override IS NULL OR price_override >= 0),
  is_available BOOLEAN NOT NULL DEFAULT true,
  schedule_override JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_outlet_item_override UNIQUE (outlet_id, item_id)
);

CREATE INDEX idx_outlet_overrides_outlet ON public.outlet_item_overrides(outlet_id);
CREATE INDEX idx_outlet_overrides_item ON public.outlet_item_overrides(item_id);

CREATE TRIGGER set_outlet_overrides_updated_at
  BEFORE UPDATE ON public.outlet_item_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. NON-RECURSIVE SECURITY DEFINER HELPERS & RLS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_menu_item_member(p_item_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.menu_items mi
    INNER JOIN public.memberships m ON m.organisation_id = mi.organisation_id
    WHERE mi.id = p_item_id AND m.user_id = auth.uid() AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_menu_item_role(
  p_item_id UUID,
  allowed_roles public.organisation_role[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.menu_items mi
    INNER JOIN public.memberships m ON m.organisation_id = mi.organisation_id
    WHERE mi.id = p_item_id
      AND m.user_id = auth.uid()
      AND m.status = 'active'
      AND m.role = ANY(allowed_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_modifier_group_member(p_group_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.modifier_groups mg
    INNER JOIN public.memberships m ON m.organisation_id = mg.organisation_id
    WHERE mg.id = p_group_id AND m.user_id = auth.uid() AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_modifier_group_role(
  p_group_id UUID,
  allowed_roles public.organisation_role[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.modifier_groups mg
    INNER JOIN public.memberships m ON m.organisation_id = mg.organisation_id
    WHERE mg.id = p_group_id
      AND m.user_id = auth.uid()
      AND m.status = 'active'
      AND m.role = ANY(allowed_roles)
  );
$$;

REVOKE ALL ON FUNCTION public.is_menu_item_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_menu_item_role(UUID, public.organisation_role[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_modifier_group_member(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_modifier_group_role(UUID, public.organisation_role[]) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_menu_item_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_menu_item_role(UUID, public.organisation_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_modifier_group_member(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_modifier_group_role(UUID, public.organisation_role[]) TO authenticated;

ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_menu_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_item_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modifier_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modifier_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlet_item_overrides ENABLE ROW LEVEL SECURITY;

-- menus
CREATE POLICY "menus_select" ON public.menus FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "menus_mutate" ON public.menus FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- outlet_menu_assignments
CREATE POLICY "outlet_menus_select" ON public.outlet_menu_assignments FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "outlet_menus_mutate" ON public.outlet_menu_assignments FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- menu_categories
CREATE POLICY "menu_categories_select" ON public.menu_categories FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "menu_categories_mutate" ON public.menu_categories FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- menu_items
CREATE POLICY "menu_items_select" ON public.menu_items FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "menu_items_mutate" ON public.menu_items FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- menu_item_variants
CREATE POLICY "variants_select" ON public.menu_item_variants FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_menu_item_member(item_id));

CREATE POLICY "variants_mutate" ON public.menu_item_variants FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_menu_item_role(item_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_menu_item_role(item_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- modifier_groups
CREATE POLICY "modifier_groups_select" ON public.modifier_groups FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_org_member(organisation_id));

CREATE POLICY "modifier_groups_mutate" ON public.modifier_groups FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_org_role(organisation_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- modifier_options
CREATE POLICY "modifier_options_select" ON public.modifier_options FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_modifier_group_member(group_id));

CREATE POLICY "modifier_options_mutate" ON public.modifier_options FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_modifier_group_role(group_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_modifier_group_role(group_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- outlet_item_overrides
CREATE POLICY "outlet_overrides_select" ON public.outlet_item_overrides FOR SELECT TO authenticated
  USING (public.is_platform_admin() OR public.is_outlet_member(outlet_id));

CREATE POLICY "outlet_overrides_mutate" ON public.outlet_item_overrides FOR ALL TO authenticated
  USING (public.is_platform_admin() OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]))
  WITH CHECK (public.is_platform_admin() OR public.has_outlet_role(outlet_id, ARRAY['hotel_owner','restaurant_owner','restaurant_manager']::public.organisation_role[]));

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET FOR MENU IMAGES (menu-assets)
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-assets',
  'menu-assets',
  true,
  5242880, -- 5 MB
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "menu_assets_public_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'menu-assets');

CREATE POLICY "menu_assets_org_upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'menu-assets'
    AND (
      public.is_platform_admin()
      OR public.has_org_role(
        ((storage.foldername(name))[1])::uuid,
        ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
      )
    )
  );

CREATE POLICY "menu_assets_org_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'menu-assets'
    AND (
      public.is_platform_admin()
      OR public.has_org_role(
        ((storage.foldername(name))[1])::uuid,
        ARRAY['hotel_owner', 'restaurant_owner', 'restaurant_manager']::public.organisation_role[]
      )
    )
  );
