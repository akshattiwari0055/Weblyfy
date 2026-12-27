"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  items: FaqItem[];
  variant?: "light" | "dark";
}

export function FaqAccordion({ items, variant = "light" }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);
  const isDark = variant === "dark";

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const triggerId = `faq-trigger-${idx}`;
        const panelId = `faq-panel-${idx}`;
        return (
          <div
            key={item.question}
            className={cn(
              "rounded-2xl border transition-all duration-200",
              isDark
                ? isOpen
                  ? "border-rose-500/30 bg-white/[0.045] shadow-[0_14px_40px_-20px_rgba(230,46,77,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-sm"
                  : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15] hover:bg-white/[0.035]"
                : isOpen
                ? "border-accent/35 bg-surface shadow-xs"
                : "border-border bg-surface"
            )}
          >
            <button
              id={triggerId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 cursor-pointer sm:gap-4 sm:px-6 sm:py-4",
                isDark
                  ? "focus-visible:ring-rose-500/60"
                  : "focus-visible:ring-ring"
              )}
            >
              <span
                className={cn(
                  "text-sm font-semibold sm:text-base",
                  isDark ? "text-white" : "text-foreground"
                )}
              >
                {item.question}
              </span>
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
                  isDark
                    ? isOpen
                      ? "rotate-180 border-rose-500/30 bg-rose-500/15 text-rose-400"
                      : "border-white/[0.1] bg-white/[0.03] text-zinc-400"
                    : isOpen
                    ? "rotate-180 border-accent/30 bg-accent/10 text-accent"
                    : "border-border bg-muted/50 text-muted-foreground"
                )}
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>

            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className={cn(
                "grid transition-all duration-200 ease-out motion-reduce:transition-none",
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p
                  className={cn(
                    "px-4 pb-4 text-sm leading-relaxed sm:px-6 sm:pb-5",
                    isDark ? "text-zinc-400" : "text-muted-foreground"
                  )}
                >
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
