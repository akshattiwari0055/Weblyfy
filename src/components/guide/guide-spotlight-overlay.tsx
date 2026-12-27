"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles, X } from "lucide-react";
import type { GuideStep } from "@/constants/guide-registry";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function GuideSpotlightOverlay({
  step,
  stepIndex,
  totalSteps,
  justCompleted,
  onNext,
  onBack,
  onSkip,
  onClose,
}: {
  step: GuideStep;
  stepIndex: number;
  totalSteps: number;
  justCompleted: boolean;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onClose: () => void;
}) {
  const [rect, setRect] = React.useState<RectBox | null>(null);
  const [viewport, setViewport] = React.useState({ w: 1280, h: 800 });

  const findVisibleTarget = React.useCallback((targetName: string): Element | null => {
    if (typeof document === "undefined") return null;
    const nodes = document.querySelectorAll(`[data-tour="${targetName}"]`);
    for (const node of Array.from(nodes)) {
      const r = node.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return node;
    }
    return null;
  }, []);

  const measure = React.useCallback(() => {
    if (typeof window === "undefined") return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    const el = findVisibleTarget(step.target);
    if (!el) {
      setRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [findVisibleTarget, step.target]);

  React.useEffect(() => {
    const el = findVisibleTarget(step.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    }

    const timer = window.setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    let ro: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }

    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== "undefined") {
      mo = new MutationObserver(measure);
      mo.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [findVisibleTarget, measure, step.target]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNext();
      if (e.key === "ArrowLeft" && stepIndex > 0) onBack();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onBack, onClose, onNext, stepIndex]);

  const isMobile = viewport.w < 768;
  const pad = 10;

  // Determine circular vs rounded-rectangle spotlight
  const useCircle = React.useMemo(() => {
    if (!rect) return false;
    if (step.shape === "circle") return true;
    if (step.shape === "rounded") return false;
    return rect.width <= 170 && rect.height <= 64;
  }, [rect, step.shape]);

  const spot = React.useMemo(() => {
    if (!rect) return null;
    if (useCircle) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = Math.max(rect.width, rect.height) / 2 + pad + 4;
      return {
        isCircle: true as const,
        cx,
        cy,
        r: radius,
        x: Math.max(0, cx - radius),
        y: Math.max(0, cy - radius),
        w: radius * 2,
        h: radius * 2,
      };
    }
    return {
      isCircle: false as const,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      r: 0,
      x: Math.max(4, rect.left - pad),
      y: Math.max(4, rect.top - pad),
      w: rect.width + pad * 2,
      h: rect.height + pad * 2,
    };
  }, [rect, useCircle]);

  // Compute smart desktop tooltip coordinates that never overlap the spotlight
  const tooltipW = 340;
  const tooltipH = 225;
  let tipLeft = Math.max(16, (viewport.w - tooltipW) / 2);
  let tipTop = Math.max(16, viewport.h - tooltipH - 24);

  if (!isMobile && spot) {
    const canRight = spot.x + spot.w + tooltipW + 32 < viewport.w;
    const canLeft = spot.x - tooltipW - 32 > 0;
    const canBottom = spot.y + spot.h + tooltipH + 28 < viewport.h;
    const canTop = spot.y - tooltipH - 28 > 0;

    if ((step.placement === "right" || spot.x < viewport.w * 0.45) && canRight) {
      tipLeft = spot.x + spot.w + 24;
      tipTop = Math.min(Math.max(16, spot.y), viewport.h - tooltipH - 16);
    } else if (step.placement === "left" && canLeft) {
      tipLeft = spot.x - tooltipW - 24;
      tipTop = Math.min(Math.max(16, spot.y), viewport.h - tooltipH - 16);
    } else if (canBottom) {
      tipLeft = Math.min(Math.max(16, spot.x), viewport.w - tooltipW - 16);
      tipTop = spot.y + spot.h + 20;
    } else if (canTop) {
      tipLeft = Math.min(Math.max(16, spot.x), viewport.w - tooltipW - 16);
      tipTop = Math.max(16, spot.y - tooltipH - 20);
    } else if (canLeft) {
      tipLeft = spot.x - tooltipW - 24;
      tipTop = Math.min(Math.max(16, spot.y), viewport.h - tooltipH - 16);
    }
  }

  const progressPct = Math.round(((stepIndex + 1) / Math.max(totalSteps, 1)) * 100);

  const connector =
    !isMobile && spot
      ? {
          x1: tipLeft + tooltipW / 2,
          y1: tipTop + (tipTop > spot.y ? 0 : tooltipH),
          x2: spot.cx,
          y2: tipTop > spot.y ? spot.y + spot.h : spot.y,
        }
      : null;

  const allowTargetInteraction = Boolean(spot) && step.interactive !== false;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none"
      role="dialog"
      aria-live="polite"
      aria-label={`Product guide step ${stepIndex + 1} of ${totalSteps}: ${step.title}`}
    >
      {/* 4-region pointer blocker outside the spotlight cutout */}
      {allowTargetInteraction && spot ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 pointer-events-auto"
            style={{ height: Math.max(0, spot.y) }}
          />
          <div
            className="fixed bottom-0 left-0 right-0 pointer-events-auto"
            style={{ top: Math.max(0, spot.y + spot.h) }}
          />
          <div
            className="fixed left-0 pointer-events-auto"
            style={{
              top: Math.max(0, spot.y),
              height: spot.h,
              width: Math.max(0, spot.x),
            }}
          />
          <div
            className="fixed right-0 pointer-events-auto"
            style={{
              top: Math.max(0, spot.y),
              height: spot.h,
              left: Math.max(0, spot.x + spot.w),
            }}
          />
        </>
      ) : (
        <div className="fixed inset-0 pointer-events-auto" />
      )}

      {/* Full-Screen Blackout SVG Mask + Glowing Beam */}
      <svg
        className="fixed inset-0 h-full w-full pointer-events-none"
        width={viewport.w}
        height={viewport.h}
      >
        <defs>
          <mask id="weblyfy-blackout-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {spot &&
              (spot.isCircle ? (
                <circle
                  cx={spot.cx}
                  cy={spot.cy}
                  r={spot.r}
                  fill="black"
                  className="transition-all duration-300 ease-out motion-reduce:transition-none"
                />
              ) : (
                <rect
                  x={spot.x}
                  y={spot.y}
                  width={spot.w}
                  height={spot.h}
                  rx="16"
                  fill="black"
                  className="transition-all duration-300 ease-out motion-reduce:transition-none"
                />
              ))}
          </mask>
          <filter id="weblyfy-spot-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker
            id="weblyfy-guide-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="4"
            orient="auto"
          >
            <path d="M0,1 L7,4 L0,7 Z" fill="#FFFFFF" />
          </marker>
        </defs>

        {/* True Blackout Backdrop rgba(0,0,0,0.84) */}
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.84)"
          mask="url(#weblyfy-blackout-mask)"
        />

        {/* Soft Glowing Spotlight Ring */}
        {spot &&
          (spot.isCircle ? (
            <circle
              cx={spot.cx}
              cy={spot.cy}
              r={spot.r}
              fill="none"
              stroke="rgba(255, 255, 255, 0.92)"
              strokeWidth="2"
              filter="url(#weblyfy-spot-glow)"
              className="transition-all duration-300 ease-out motion-reduce:transition-none"
            />
          ) : (
            <rect
              x={spot.x}
              y={spot.y}
              width={spot.w}
              height={spot.h}
              rx="16"
              fill="none"
              stroke="rgba(255, 255, 255, 0.9)"
              strokeWidth="2"
              filter="url(#weblyfy-spot-glow)"
              className="transition-all duration-300 ease-out motion-reduce:transition-none"
            />
          ))}

        {/* Curved Connector */}
        {connector && (
          <path
            d={`M ${connector.x1} ${connector.y1} Q ${(connector.x1 + connector.x2) / 2} ${connector.y1}, ${connector.x2} ${connector.y2}`}
            fill="none"
            stroke="rgba(255, 255, 255, 0.85)"
            strokeWidth="2"
            strokeDasharray="5 4"
            markerEnd="url(#weblyfy-guide-arrow)"
          />
        )}
      </svg>

      {/* Floating Tooltip (Desktop/Tablet) or Bottom Sheet (Mobile) */}
      <div
        style={
          isMobile
            ? undefined
            : { top: `${tipTop}px`, left: `${tipLeft}px`, width: `${tooltipW}px` }
        }
        className={cn(
          "pointer-events-auto rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 shadow-2xl transition-all duration-300 ease-out motion-reduce:transition-none",
          isMobile ? "fixed inset-x-3 bottom-3" : "fixed"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E62E4D]">
            <Sparkles className="h-3.5 w-3.5" />
            Step {stepIndex + 1} of {totalSteps}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="rounded-lg p-1 text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#182131]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-[#263244]">
          <div
            className="h-full rounded-full bg-[#E62E4D] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-3 space-y-1.5">
          <h3 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
            {step.title}
          </h3>
          <p className="text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
            {step.description}
          </p>
        </div>

        {justCompleted ? (
          <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Step completed! Moving to next...
          </div>
        ) : step.actionHint ? (
          <div className="mt-3 rounded-xl bg-[#FFF1F3] dark:bg-[#E62E4D]/15 px-3 py-2 text-[11px] font-semibold text-[#E62E4D]">
            Action: {step.actionHint}
          </div>
        ) : null}

        <div className="mt-4 flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {stepIndex > 0 && (
              <Button type="button" size="sm" variant="outline" onClick={onBack}>
                <ArrowLeft className="mr-1 h-3.5 w-3.5" /> Back
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={onSkip}
              className="text-xs text-[#64748B]"
            >
              Skip
            </Button>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={onNext}
            className="bg-[#E62E4D] text-white hover:bg-[#d12543]"
          >
            {stepIndex + 1 >= totalSteps ? "Finish" : "Next"}
            <ArrowRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
