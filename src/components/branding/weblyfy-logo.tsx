import * as React from "react";
import { cn } from "@/lib/utils/cn";

interface WeblyfyLogoProps {
  className?: string;
  showTagline?: boolean;
  collapsed?: boolean;
  size?: "sm" | "md" | "lg";
}

export function WeblyfyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-8 w-8 shrink-0", className)}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        className="fill-accent/10 stroke-accent/30"
        strokeWidth="1.25"
      />
      {/* Four precision table/grid nodes connected by an elevated W-bridge */}
      <path
        d="M7.5 10.5L11.5 21.5L16 12.5L20.5 21.5L24.5 10.5"
        className="stroke-accent"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="7.5" cy="10.5" r="1.75" className="fill-accent" />
      <circle cx="24.5" cy="10.5" r="1.75" className="fill-accent" />
      <circle cx="16" cy="12.5" r="1.5" className="fill-foreground" />
    </svg>
  );
}

export function WeblyfyLogo({
  className,
  showTagline = false,
  collapsed = false,
  size = "md",
}: WeblyfyLogoProps) {
  const sizeClasses = {
    sm: { mark: "h-7 w-7", text: "text-base" },
    md: { mark: "h-8 w-8", text: "text-lg" },
    lg: { mark: "h-9 w-9", text: "text-xl" },
  }[size];

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <WeblyfyMark className={sizeClasses.mark} />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "font-semibold tracking-tight text-foreground",
                sizeClasses.text
              )}
            >
              WEBLYFY
            </span>
            <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-accent uppercase">
              OS
            </span>
          </div>
          {showTagline && (
            <span className="mt-1 text-[11px] font-medium text-muted-foreground">
              Restaurant Operating System
            </span>
          )}
        </div>
      )}
    </div>
  );
}
