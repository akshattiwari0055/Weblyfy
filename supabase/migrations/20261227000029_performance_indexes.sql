-- Performance indexes for ultra-fast Lite & Pro storefront, checkout, and owner dashboard queries

CREATE INDEX IF NOT EXISTS idx_orders_org_source_created
  ON public.orders (organisation_id, order_source, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_order_token
  ON public.orders (order_token);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON public.order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_created
  ON public.order_status_history (order_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_menu_items_org_menu_avail
  ON public.menu_items (organisation_id, menu_id, is_available, display_order);

CREATE INDEX IF NOT EXISTS idx_menus_org_status
  ON public.menus (organisation_id, status);

CREATE INDEX IF NOT EXISTS idx_business_page_settings_org
  ON public.business_page_settings (organisation_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);
