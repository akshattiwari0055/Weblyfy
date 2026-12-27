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

  const measure = React.useCallback(() => {
    if (typeof window === "undefined") return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) {
      setRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setRect(null);
      return;
    }

    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [step.target]);

  React.useEffect(() => {
    const el = document.querySelector(`[data-tour="${step.target}"]`);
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

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      ro?.disconnect();
    };
  }, [measure, step.target]);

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
  const pad = 8;
  const spot = rect
    ? {
        x: Math.max(4, rect.left - pad),
        y: Math.max(4, rect.top - pad),
        w: rect.width + pad * 2,
        h: rect.height + pad * 2,
      }
    : null;

  // Compute smart desktop tooltip coordinates
  const tooltipW = 340;
  const tooltipH = 220;
  let tipLeft = Math.max(16, (viewport.w - tooltipW) / 2);
  let tipTop = Math.max(16, viewport.h - tooltipH - 24);

  if (!isMobile && spot) {
    const preferRight =
      (step.placement === "right" || spot.x < viewport.w * 0.4) &&
      spot.x + spot.w + tooltipW + 32 < viewport.w;
    const preferBottom = spot.y + spot.h + tooltipH + 32 < viewport.h;

    if (preferRight) {
      tipLeft = spot.x + spot.w + 24;
      tipTop = Math.min(Math.max(16, spot.y), viewport.h - tooltipH - 16);
    } else if (preferBottom) {
      tipLeft = Math.min(Math.max(16, spot.x), viewport.w - tooltipW - 16);
      tipTop = spot.y + spot.h + 20;
    } else {
      tipLeft = Math.min(Math.max(16, spot.x), viewport.w - tooltipW - 16);
      tipTop = Math.max(16, spot.y - tooltipH - 20);
    }
  }

  const progressPct = Math.round(((stepIndex + 1) / Math.max(totalSteps, 1)) * 100);

  // Connector coordinates from tooltip edge to spotlight center
  const connector =
    !isMobile && spot
      ? {
          x1: tipLeft + tooltipW / 2,
          y1: tipTop + (tipTop > spot.y ? 0 : tooltipH),
          x2: spot.x + spot.w / 2,
          y2: spot.y + (tipTop > spot.y ? spot.h : 0),
        }
      : null;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none"
      role="dialog"
      aria-live="polite"
      aria-label={`Product guide step ${stepIndex + 1} of ${totalSteps}: ${step.title}`}
    >
      {/* Smooth SVG Spotlight Mask */}
      <svg
        className="fixed inset-0 h-full w-full pointer-events-none transition-all duration-300"
        width={viewport.w}
        height={viewport.h}
      >
        <defs>
          <mask id="weblyfy-guide-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            {spot && (
              <rect
                x={spot.x}
                y={spot.y}
                width={spot.w}
                height={spot.h}
                rx="14"
                fill="black"
              />
            )}
          </mask>
          <marker
            id="weblyfy-guide-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="4"
            orient="auto"
          >
            <path d="M0,1 L7,4 L0,7 Z" fill="#E62E4D" />
          </marker>
        </defs>

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(11, 15, 25, 0.62)"
          mask="url(#weblyfy-guide-mask)"
        />

        {spot && (
          <rect
            x={spot.x}
            y={spot.y}
            width={spot.w}
            height={spot.h}
            rx="14"
            fill="none"
            stroke="#E62E4D"
            strokeWidth="2.5"
            className="transition-all duration-300"
          />
        )}

        {connector && (
          <path
            d={`M ${connector.x1} ${connector.y1} Q ${(connector.x1 + connector.x2) / 2} ${connector.y1}, ${connector.x2} ${connector.y2}`}
            fill="none"
            stroke="#E62E4D"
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
          "pointer-events-auto rounded-2xl border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-5 shadow-2xl transition-all duration-300",
          isMobile
            ? "fixed inset-x-3 bottom-3"
            : "fixed"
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
