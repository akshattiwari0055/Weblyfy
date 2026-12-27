"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleHelp,
  Layers,
  LayoutGrid,
  LogIn,
  Store,
  Workflow,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { cn } from "@/lib/utils/cn";

export const MARKETING_NAV_LINKS = [
  {
    id: "architecture",
    href: "#architecture",
    label: "Architecture",
    description: "Multi-tenant & RLS foundation",
    icon: Layers,
  },
  {
    id: "modules",
    href: "#modules",
    label: "Modules",
    description: "KOT, POS billing & tables",
    icon: LayoutGrid,
  },
  {
    id: "workflow",
    href: "#workflow",
    label: "Workflow",
    description: "Onboarding to live service",
    icon: Workflow,
  },
  {
    id: "venues",
    href: "#venues",
    label: "Venues",
    description: "Hotels, dining & cafes",
    icon: Store,
  },
  {
    id: "faq",
    href: "#faq",
    label: "FAQ",
    description: "Security & platform answers",
    icon: CircleHelp,
  },
] as const;

export function MarketingNavbar() {
  const [scrolled, setScrolled] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string>("architecture");

  React.useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sectionIds = MARKETING_NAV_LINKS.map((l) => l.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled ? "px-3 pt-2.5 sm:px-6" : "px-0 pt-0"
      )}
    >
      <div
        className={cn(
          "mx-auto flex items-center justify-between gap-3 transition-all duration-300",
          scrolled
            ? "h-14 max-w-6xl rounded-2xl border border-border/80 bg-surface/80 px-3 shadow-[0_10px_36px_-12px_rgba(15,23,42,0.14)] backdrop-blur-xl dark:bg-surface/75 dark:shadow-[0_12px_40px_-10px_rgba(0,0,0,0.55)] sm:px-4"
            : "h-[72px] max-w-7xl border-b border-border/70 bg-surface/85 px-4 backdrop-blur-xl sm:px-6"
        )}
      >
        {/* Brand */}
        <Link
          href="/"
          className="group shrink-0 rounded-xl px-1 py-1 transition-transform duration-200 hover:scale-[1.015] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <WeblyfyLogo size={scrolled ? "sm" : "md"} />
        </Link>

        {/* Center Floating Icon Nav Pill */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 rounded-full border border-border/80 bg-muted/65 p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-md lg:flex dark:bg-background/60 dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.3)]"
        >
          {MARKETING_NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "group relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-surface text-foreground shadow-[0_1px_3px_rgba(15,23,42,0.08),0_0_0_1px_var(--border)] dark:bg-surface-elevated"
                    : "text-muted-foreground hover:bg-surface/60 hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-all duration-200 group-hover:scale-110",
                    isActive
                      ? "text-accent"
                      : "text-muted-foreground/80 group-hover:text-accent"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Compact Tablet Nav (md to lg) */}
        <nav
          aria-label="Primary tablet"
          className="hidden items-center gap-1 rounded-full border border-border/80 bg-muted/60 p-1 md:flex lg:hidden"
        >
          {MARKETING_NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "inline-flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-surface text-accent shadow-xs ring-1 ring-border"
                    : "text-muted-foreground hover:bg-surface/70 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            );
          })}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/login"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-transparent px-3.5 text-[13px] font-medium text-foreground/80 whitespace-nowrap transition-all duration-200 hover:border-border hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
          >
            <LogIn className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Sign in</span>
          </Link>

          <Link
            href="/register"
            className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-b from-accent to-[#c81e3a] px-4 text-[13px] font-semibold text-accent-foreground whitespace-nowrap shadow-[0_6px_18px_-6px_rgba(230,46,77,0.55)] ring-1 ring-inset ring-white/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-6px_rgba(230,46,77,0.65)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 dark:from-accent dark:to-rose-500 dark:shadow-[0_6px_20px_-6px_rgba(251,113,133,0.45)] sm:px-5"
          >
            <span className="hidden sm:inline">Create workspace</span>
            <span className="sm:hidden">Get started</span>
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          <MobileNav />
        </div>
      </div>
    </header>
  );
}
