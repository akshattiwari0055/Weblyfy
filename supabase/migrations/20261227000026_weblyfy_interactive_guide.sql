-- ============================================================================
-- WEBLYFY — THE INTERACTIVE PRODUCT GUIDE: Persistence & Analytics
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_onboarding_guides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  onboarding_version INTEGER NOT NULL DEFAULT 1,
  welcome_completed BOOLEAN NOT NULL DEFAULT false,
  welcome_dismissed BOOLEAN NOT NULL DEFAULT false,
  experience_selected TEXT CHECK (experience_selected IS NULL OR experience_selected IN ('lite', 'pro')),
  active_guide TEXT,
  active_step_index INTEGER NOT NULL DEFAULT 0,
  completed_steps TEXT[] NOT NULL DEFAULT '{}'::text[],
  dismissed_guides TEXT[] NOT NULL DEFAULT '{}'::text[],
  checklist_state JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_uog_user_business
  ON public.user_onboarding_guides(user_id, business_id);

CREATE TRIGGER set_user_onboarding_guides_updated_at
  BEFORE UPDATE ON public.user_onboarding_guides
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.onboarding_analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  event_name TEXT NOT NULL CHECK (char_length(trim(event_name)) BETWEEN 2 AND 80),
  guide_id TEXT,
  step_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_oae_business_event_created
  ON public.onboarding_analytics_events(business_id, event_name, created_at DESC);

ALTER TABLE public.user_onboarding_guides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "uog_own_records" ON public.user_onboarding_guides;
CREATE POLICY "uog_own_records" ON public.user_onboarding_guides
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(business_id))
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(business_id));

DROP POLICY IF EXISTS "oae_own_records" ON public.onboarding_analytics_events;
CREATE POLICY "oae_own_records" ON public.onboarding_analytics_events
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_org_member(business_id))
  WITH CHECK (user_id = auth.uid() AND public.is_org_member(business_id));
