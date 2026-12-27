"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { HelpCircle, Play, X } from "lucide-react";
import {
  FEATURE_GUIDES,
  getPersonalizedLiteGuide,
  getPersonalizedProGuide,
  ROUTE_FIRST_VISIT_GUIDE,
  type GuideDefinition,
  type GuideTriggerType,
} from "@/constants/guide-registry";
import {
  getOnboardingGuideStateAction,
  saveOnboardingGuideStateAction,
  selectBusinessExperienceAction,
  trackOnboardingEventAction,
  type OnboardingGuideRecord,
} from "@/services/guide-actions";
import { GuideHelpPanel } from "@/components/guide/guide-help-panel";
import { GuideSpotlightOverlay } from "@/components/guide/guide-spotlight-overlay";
import {
  GuideExperienceSelector,
  GuideWelcomeScreen,
} from "@/components/guide/guide-welcome";
import { Button } from "@/components/ui/button";

interface GuideContextValue {
  openHelp: () => void;
  startFullTour: () => void;
  startGuide: (guideId: string) => void;
}

const GuideContext = React.createContext<GuideContextValue>({
  openHelp: () => {},
  startFullTour: () => {},
  startGuide: () => {},
});

export function useGuide() {
  return React.useContext(GuideContext);
}

export function GuideLauncher({ className }: { className?: string }) {
  const { openHelp } = useGuide();
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      data-tour="guide-help-trigger"
      onClick={openHelp}
      className={className}
    >
      <HelpCircle className="mr-1.5 h-4 w-4 text-[#E62E4D]" />
      <span>Help</span>
    </Button>
  );
}

export function GuideProvider({
  businessId,
  businessName,
  businessMode,
  businessType,
  interactionMode,
  enabledFeatures,
  children,
}: {
  businessId: string;
  businessName: string;
  businessMode: "lite" | "pro";
  businessType: string;
  interactionMode: string;
  enabledFeatures?: Record<string, boolean>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [state, setState] = React.useState<OnboardingGuideRecord | null>(null);
  const [loaded, setLoaded] = React.useState(false);
  const [showWelcome, setShowWelcome] = React.useState(false);
  const [showExpSelect, setShowExpSelect] = React.useState(false);
  const [activeGuideId, setActiveGuideId] = React.useState<string | null>(null);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [justCompleted, setJustCompleted] = React.useState(false);
  const [showResumeBanner, setShowResumeBanner] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);

  const fullGuide: GuideDefinition = React.useMemo(() => {
    if (businessMode === "lite") {
      return getPersonalizedLiteGuide({ businessType, interactionMode });
    }
    return getPersonalizedProGuide({ enabledFeatures });
  }, [businessMode, businessType, enabledFeatures, interactionMode]);

  const activeGuide: GuideDefinition | null = React.useMemo(() => {
    if (!activeGuideId) return null;
    if (activeGuideId === "lite-full" || activeGuideId === "pro-full") {
      return fullGuide;
    }
    return FEATURE_GUIDES[activeGuideId] ?? null;
  }, [activeGuideId, fullGuide]);

  const currentStep = activeGuide?.steps[stepIndex] ?? null;

  // Load persisted state from Supabase once per businessId
  React.useEffect(() => {
    let cancelled = false;
    void getOnboardingGuideStateAction(businessId).then((rec) => {
      if (cancelled) return;
      setState(rec);
      setLoaded(true);

      if (!rec) {
        setShowWelcome(true);
        void trackOnboardingEventAction({
          businessId,
          eventName: "welcome_viewed",
        });
        return;
      }

      if (!rec.welcome_completed && !rec.welcome_dismissed) {
        setShowWelcome(true);
      } else if (
        rec.active_guide &&
        !rec.completed_at &&
        !(rec.dismissed_guides ?? []).includes(rec.active_guide)
      ) {
        setShowResumeBanner(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [businessId]);

  const persist = React.useCallback(
    async (patch: Parameters<typeof saveOnboardingGuideStateAction>[1]) => {
      setState((prev) =>
        prev
          ? { ...prev, ...patch }
          : ({
              id: "pending",
              user_id: "",
              business_id: businessId,
              onboarding_version: 1,
              welcome_completed: false,
              welcome_dismissed: false,
              experience_selected: null,
              active_guide: null,
              active_step_index: 0,
              completed_steps: [],
              dismissed_guides: [],
              checklist_state: {},
              last_active_at: new Date().toISOString(),
              completed_at: null,
              ...patch,
            } as OnboardingGuideRecord)
      );
      await saveOnboardingGuideStateAction(businessId, patch);
    },
    [businessId]
  );

  const startGuide = React.useCallback(
    (guideId: string, startAt = 0) => {
      const g =
        guideId === "lite-full" || guideId === "pro-full"
          ? fullGuide
          : FEATURE_GUIDES[guideId];
      if (!g || g.steps.length === 0) return;

      const idx = Math.min(startAt, g.steps.length - 1);
      setShowResumeBanner(false);
      setActiveGuideId(g.id);
      setStepIndex(idx);

      const targetRoute = g.steps[idx]?.route;
      if (targetRoute && pathname !== targetRoute) {
        router.push(targetRoute);
      }

      void persist({ active_guide: g.id, active_step_index: idx });
      void trackOnboardingEventAction({
        businessId,
        eventName: "guide_started",
        guideId: g.id,
      });
    },
    [businessId, fullGuide, pathname, persist, router]
  );

  const startFullTour = React.useCallback(() => {
    startGuide(fullGuide.id, 0);
  }, [fullGuide.id, startGuide]);

  const advanceStep = React.useCallback(
    (completed = true) => {
      if (!activeGuide || !currentStep) return;

      const prevSteps = state?.completed_steps ?? [];
      const nextCompleted =
        completed && !prevSteps.includes(currentStep.id)
          ? [...prevSteps, currentStep.id]
          : prevSteps;

      if (completed) {
        void trackOnboardingEventAction({
          businessId,
          eventName: "guide_step_completed",
          guideId: activeGuide.id,
          stepId: currentStep.id,
        });
      }

      const nextIdx = stepIndex + 1;
      if (nextIdx >= activeGuide.steps.length) {
        setActiveGuideId(null);
        setStepIndex(0);
        void persist({
          active_guide: null,
          active_step_index: 0,
          completed_steps: nextCompleted,
          completed_at:
            activeGuide.id === fullGuide.id
              ? new Date().toISOString()
              : state?.completed_at ?? null,
        });
        void trackOnboardingEventAction({
          businessId,
          eventName: "guide_completed",
          guideId: activeGuide.id,
        });
        return;
      }

      const nextStep = activeGuide.steps[nextIdx];
      setStepIndex(nextIdx);
      if (nextStep?.route && pathname !== nextStep.route) {
        router.push(nextStep.route);
      }
      void persist({
        active_guide: activeGuide.id,
        active_step_index: nextIdx,
        completed_steps: nextCompleted,
      });
    },
    [
      activeGuide,
      businessId,
      currentStep,
      fullGuide.id,
      pathname,
      persist,
      router,
      state?.completed_at,
      state?.completed_steps,
      stepIndex,
    ]
  );

  // Action-based progression: listen for real domain actions & target clicks
  React.useEffect(() => {
    if (!currentStep) return;

    const onGuideAction = (e: Event) => {
      const detail = (e as CustomEvent<{ trigger: GuideTriggerType; stepId?: string }>).detail;
      if (!detail) return;
      if (
        currentStep.trigger === detail.trigger ||
        (detail.stepId && detail.stepId === currentStep.id)
      ) {
        setJustCompleted(true);
        window.setTimeout(() => {
          setJustCompleted(false);
          advanceStep(true);
        }, 700);
      }
    };

    const onDocClick = (e: MouseEvent) => {
      if (currentStep.trigger !== "click_target") return;
      const targetEls = document.querySelectorAll(`[data-tour="${currentStep.target}"]`);
      const clickedTarget = Array.from(targetEls).some((el) =>
        el.contains(e.target as Node)
      );
      if (clickedTarget) {
        setJustCompleted(true);
        window.setTimeout(() => {
          setJustCompleted(false);
          advanceStep(true);
        }, 450);
      }
    };

    window.addEventListener("weblyfy-guide-action", onGuideAction);
    document.addEventListener("click", onDocClick, true);
    return () => {
      window.removeEventListener("weblyfy-guide-action", onGuideAction);
      document.removeEventListener("click", onDocClick, true);
    };
  }, [advanceStep, currentStep]);

  // First-visit contextual feature guidance (only when state is persisted in DB)
  React.useEffect(() => {
    if (!loaded || !state || showWelcome || showExpSelect || activeGuideId) return;
    const featureGuideId = ROUTE_FIRST_VISIT_GUIDE[pathname];
    if (!featureGuideId) return;
    const dismissed = state.dismissed_guides ?? [];
    if (dismissed.includes(featureGuideId)) return;

    const timer = window.setTimeout(() => {
      void persist({
        dismissed_guides: [...dismissed, featureGuideId],
      });
      startGuide(featureGuideId, 0);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [
    activeGuideId,
    loaded,
    pathname,
    persist,
    showExpSelect,
    showWelcome,
    startGuide,
    state,
  ]);

  function handleSkipOrClose() {
    if (!activeGuide) return;
    const dismissed = state?.dismissed_guides ?? [];
    const nextDismissed = dismissed.includes(activeGuide.id)
      ? dismissed
      : [...dismissed, activeGuide.id];
    setActiveGuideId(null);
    void persist({
      active_guide: null,
      dismissed_guides: nextDismissed,
    });
    void trackOnboardingEventAction({
      businessId,
      eventName: "guide_skipped",
      guideId: activeGuide.id,
      stepId: currentStep?.id,
    });
  }

  return (
    <GuideContext.Provider
      value={{
        openHelp: () => setHelpOpen(true),
        startFullTour,
        startGuide: (id) => startGuide(id, 0),
      }}
    >
      {children}

      {showWelcome && (
        <GuideWelcomeScreen
          businessName={businessName}
          onGetStarted={() => {
            setShowWelcome(false);
            void trackOnboardingEventAction({
              businessId,
              eventName: "welcome_completed",
            });
            if (!state?.experience_selected) {
              setShowExpSelect(true);
            } else {
              startFullTour();
            }
          }}
          onExploreOwn={() => {
            setShowWelcome(false);
            void persist({ welcome_dismissed: true });
          }}
        />
      )}

      {showExpSelect && (
        <GuideExperienceSelector
          currentMode={businessMode}
          onSelect={(mode) => {
            setShowExpSelect(false);
            void selectBusinessExperienceAction({ businessId, experience: mode });
            if (mode === "pro" && businessMode === "lite") {
              router.push("/dashboard/upgrade");
            } else {
              startFullTour();
            }
          }}
          onSkip={() => {
            setShowExpSelect(false);
            void persist({ welcome_completed: true });
          }}
        />
      )}

      {showResumeBanner && !activeGuide && state?.active_guide && (
        <div className="fixed bottom-20 right-4 z-40 flex items-center gap-3 rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] px-4 py-3 shadow-xl md:bottom-5">
          <span className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
            Continue where you left off?
          </span>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              startGuide(state.active_guide!, state.active_step_index ?? 0)
            }
            className="h-7 bg-[#E62E4D] text-xs text-white hover:bg-[#d12543]"
          >
            <Play className="mr-1 h-3 w-3" /> Resume
          </Button>
          <button
            type="button"
            aria-label="Dismiss resume prompt"
            onClick={() => {
              setShowResumeBanner(false);
              void persist({ active_guide: null });
            }}
            className="text-[#64748B] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeGuide && currentStep && (
        <GuideSpotlightOverlay
          step={currentStep}
          stepIndex={stepIndex}
          totalSteps={activeGuide.steps.length}
          justCompleted={justCompleted}
          onNext={() => advanceStep(true)}
          onBack={() => setStepIndex((i) => Math.max(0, i - 1))}
          onSkip={handleSkipOrClose}
          onClose={handleSkipOrClose}
        />
      )}

      <GuideHelpPanel
        open={helpOpen}
        mode={businessMode}
        completedStepsCount={(state?.completed_steps ?? []).length}
        onClose={() => setHelpOpen(false)}
        onStartFullTour={startFullTour}
        onStartFeatureGuide={(id) => startGuide(id, 0)}
      />
    </GuideContext.Provider>
  );
}
