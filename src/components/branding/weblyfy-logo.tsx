import * as React from "react";
import { cn } from "@/lib/utils/cn";

interface WeblyfyLogoProps {
  className?: string;
  showTagline?: boolean;
  collapsed?: boolean;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
}

export function WeblyfyMark({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, "");
  const bgGradId = `weblyfy-bg-${uid}`;
  const sheenGradId = `weblyfy-sheen-${uid}`;
  const strokeGradId = `weblyfy-rim-${uid}`;

  return (
    <div
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] shadow-[0_6px_16px_-4px_rgba(225,29,72,0.45),0_2px_4px_-1px_rgba(15,23,42,0.12)]",
        className
      )}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={bgGradId}
            x1="2"
            y1="1"
            x2="34"
            y2="35"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ff476c" />
            <stop offset="52%" stopColor="#e62e4d" />
            <stop offset="100%" stopColor="#b01230" />
          </linearGradient>

          <radialGradient
            id={sheenGradId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(11 5) rotate(52) scale(24 22)"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>

          <linearGradient
            id={strokeGradId}
            x1="18"
            y1="0"
            x2="18"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        <rect width="36" height="36" rx="10" fill={`url(#${bgGradId})`} />
        <rect width="36" height="36" rx="10" fill={`url(#${sheenGradId})`} />
        <rect
          x="0.5"
          y="0.5"
          width="35"
          height="35"
          rx="9.5"
          stroke={`url(#${strokeGradId})`}
          strokeWidth="1"
        />

        {/* Subtle recessed shadow beneath the monogram */}
        <path
          d="M7.6 12L12.5 24.4L18 13.6L23.5 24.4L28.4 12"
          stroke="#6b0a1f"
          strokeOpacity="0.34"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="translate(0 1.2)"
        />
        {/* Crisp symmetric geometric W monogram */}
        <path
          d="M7.6 12L12.5 24.4L18 13.6L23.5 24.4L28.4 12"
          stroke="#ffffff"
          strokeWidth="3.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="9.2" r="1.35" fill="#ffffff" fillOpacity="0.92" />
      </svg>
    </div>
  );
}

export function WeblyfyLogo({
  className,
  showTagline = false,
  collapsed = false,
  size = "md",
  inverted = false,
}: WeblyfyLogoProps) {
  const sizeClasses = {
    sm: {
      mark: "h-7 w-7 rounded-[8px]",
      text: "text-[17px]",
    },
    md: {
      mark: "h-9 w-9 rounded-[10px]",
      text: "text-[20px]",
    },
    lg: {
      mark: "h-10 w-10 rounded-[11px]",
      text: "text-[22px]",
    },
  }[size];

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5 select-none",
        className
      )}
    >
      <WeblyfyMark className={sizeClasses.mark} />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-extrabold tracking-[-0.035em]",
              inverted ? "text-white" : "text-foreground",
              sizeClasses.text
            )}
          >
            Weblyfy
          </span>
          {showTagline && (
            <span
              className={cn(
                "mt-1 text-[11px] font-medium tracking-wide",
                inverted ? "text-zinc-400" : "text-muted-foreground"
              )}
            >
              Restaurant Operating System
            </span>
          )}
        </div>
      )}
    </div>
  );
}
