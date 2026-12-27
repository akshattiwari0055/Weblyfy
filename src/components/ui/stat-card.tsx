import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: LucideIcon;
  badge?: string;
  tone?: "accent" | "success" | "warning" | "info" | "neutral";
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatCardProps["tone"]>, string> = {
  accent: "bg-accent/10 text-accent",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  neutral: "bg-muted text-muted-foreground",
};

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  badge,
  tone = "accent",
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface p-5 shadow-2xs transition-colors hover:border-accent/35",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          {badge && (
            <span className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {badge}
            </span>
          )}
          {Icon && (
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg",
                TONE_CLASSES[tone]
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
        </div>
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
      {subtext && (
        <p className="mt-1 text-xs text-muted-foreground">{subtext}</p>
      )}
    </div>
  );
}
