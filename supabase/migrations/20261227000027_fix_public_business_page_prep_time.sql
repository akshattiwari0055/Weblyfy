-- Hotfix: menu_items uses prep_time_minutes (not preparation_time_mins)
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
