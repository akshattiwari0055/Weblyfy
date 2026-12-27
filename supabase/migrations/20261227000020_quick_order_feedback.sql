-- Quick 1-5 star + optional message feedback RPC by public order_token

CREATE OR REPLACE FUNCTION public.submit_quick_order_feedback(
  p_order_token TEXT,
  p_rating SMALLINT,
  p_message TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_order RECORD;
  v_existing UUID;
  v_settings RECORD;
  v_mod_status TEXT := 'pending';
  v_fb_id UUID;
BEGIN
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Please select a rating between 1 and 5 stars.';
  END IF;

  SELECT id, organisation_id, outlet_id, status
  INTO v_order
  FROM public.orders
  WHERE order_token = trim(p_order_token)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.status <> 'completed' THEN
    RAISE EXCEPTION 'Feedback can be submitted once the order is completed.';
  END IF;

  SELECT id INTO v_existing
  FROM public.customer_feedback
  WHERE order_id = v_order.id AND submitted_at IS NOT NULL
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('feedback_id', v_existing, 'already_submitted', true);
  END IF;

  SELECT auto_publish_min_rating INTO v_settings
  FROM public.feedback_settings
  WHERE organisation_id = v_order.organisation_id
  LIMIT 1;

  IF FOUND AND p_rating >= COALESCE(v_settings.auto_publish_min_rating, 4) THEN
    v_mod_status := 'published';
  END IF;

  INSERT INTO public.customer_feedback (
    organisation_id, outlet_id, order_id, rating, written_review,
    moderation_status, submitted_at
  )
  VALUES (
    v_order.organisation_id,
    v_order.outlet_id,
    v_order.id,
    p_rating,
    NULLIF(trim(COALESCE(p_message, '')), ''),
    v_mod_status,
    NOW()
  )
  RETURNING id INTO v_fb_id;

  RETURN jsonb_build_object('feedback_id', v_fb_id, 'already_submitted', false);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_quick_order_feedback(TEXT, SMALLINT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_quick_order_feedback(TEXT, SMALLINT, TEXT) TO anon, authenticated;
