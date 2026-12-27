"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CreditCard,
  LayoutGrid,
  LogIn,
  Store,
} from "lucide-react";
import { WeblyfyMark } from "@/components/branding/weblyfy-logo";
import { MobileNav } from "@/components/marketing/mobile-nav";
import { cn } from "@/lib/utils/cn";

export const MARKETING_NAV_LINKS = [
  {
    id: "modules",
    href: "#modules",
    label: "Product",
    description: "KOT, POS billing & live tables",
    icon: LayoutGrid,
  },
  {
    id: "venues",
    href: "#venues",
    label: "Solutions",
    description: "Hotels, dining & cafes",
    icon: Store,
  },
  {
    id: "workflow",
    href: "#workflow",
    label: "Pricing",
    description: "Rollout & commercial setup",
    icon: CreditCard,
  },
  {
    id: "faq",
    href: "#faq",
    label: "Resources",
    description: "Security & architecture FAQ",
    icon: BookOpen,
  },
] as const;

export function MarketingNavbar() {
  const [scrolled, setScrolled] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string>("modules");

  React.useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => {
        if (!prev && y > 40) return true;
        if (prev && y < 16) return false;
        return prev;
      });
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
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-2.5 sm:px-6 pointer-events-none">
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-2xl border px-4 transition-[background-color,border-color,box-shadow,max-width] duration-300 ease-out sm:px-5",
          scrolled
            ? "max-w-6xl border-white/[0.12] bg-[#101017]/85 shadow-[0_18px_48px_-14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl"
            : "border-white/[0.06] bg-[#0B0B10]/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-lg"
        )}
      >
        {/* Brand: Malabar Hospitality Group */}
        <Link
          href="/"
          className="group inline-flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
        >
          <WeblyfyMark className="h-8 w-8 rounded-[9px]" />
          <span className="text-[15px] font-bold tracking-[-0.025em] text-[#F4F4F6] whitespace-nowrap">
            Malabar Hospitality Group
          </span>
        </Link>

        {/* Center Floating Glass Icon Nav Pill */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-md lg:flex"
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
                  "group relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60",
                  isActive
                    ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(255,255,255,0.1)]"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-all duration-200 group-hover:scale-110",
                    isActive
                      ? "text-rose-400"
                      : "text-zinc-500 group-hover:text-rose-400"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Compact Tablet Icon Dock (md to lg) */}
        <nav
          aria-label="Primary tablet"
          className="hidden items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1 md:flex lg:hidden"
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
                  "inline-flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60",
                  isActive
                    ? "bg-white/[0.1] text-rose-400 ring-1 ring-white/15"
                    : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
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
            className="hidden h-9 items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-3.5 text-[13px] font-medium text-zinc-200 whitespace-nowrap transition-all duration-200 hover:border-white/20 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 sm:inline-flex"
          >
            <LogIn className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            <span>Sign In</span>
          </Link>

          <Link
            href="/register"
            className="group hidden h-9 items-center gap-1.5 rounded-full bg-gradient-to-b from-[#f43f5e] via-[#e62e4d] to-[#9f1239] px-4 text-[13px] font-semibold text-white whitespace-nowrap shadow-[0_6px_22px_-4px_rgba(230,46,77,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-4px_rgba(230,46,77,0.7),inset_0_1px_0_rgba(255,255,255,0.34)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/70 sm:inline-flex sm:px-5"
          >
            <span>Start Workspace</span>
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
