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
    <header className="fixed inset-x-0 top-0 z-40 px-2.5 pt-2 sm:px-6 sm:pt-2.5 pointer-events-none">
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 rounded-2xl border px-3 transition-[background-color,border-color,box-shadow,max-width] duration-300 ease-out sm:gap-3 sm:px-5",
          scrolled
            ? "max-w-6xl border-[#E5E7EB] bg-white/95 shadow-lg backdrop-blur-xl"
            : "border-[#E5E7EB] bg-white/85 shadow-xs backdrop-blur-lg"
        )}
      >
        {/* Brand: Weblyfy */}
        <Link
          href="/"
          className="group inline-flex shrink-0 items-center gap-2.5 rounded-xl px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60"
        >
          <WeblyfyMark className="h-8 w-8 rounded-[9px]" />
          <span className="text-[17px] font-extrabold tracking-[-0.035em] text-[#111827] whitespace-nowrap">
            Weblyfy
          </span>
        </Link>

        {/* Center Floating Glass Icon Nav Pill */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] p-1 lg:flex"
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
                  "group relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60",
                  isActive
                    ? "bg-white text-[#111827] shadow-xs ring-1 ring-[#E5E7EB]"
                    : "text-[#64748B] hover:bg-white/70 hover:text-[#111827]"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 transition-all duration-200 group-hover:scale-110",
                    isActive
                      ? "text-[#E62E4D]"
                      : "text-[#94A3B8] group-hover:text-[#E62E4D]"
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
          className="hidden items-center gap-1 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] p-1 md:flex lg:hidden"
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
                  "inline-flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60",
                  isActive
                    ? "bg-white text-[#E62E4D] ring-1 ring-[#E5E7EB]"
                    : "text-[#64748B] hover:bg-white hover:text-[#111827]"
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
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-[13px] font-medium text-[#111827] whitespace-nowrap transition-all duration-200 hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60 sm:inline-flex"
          >
            <LogIn className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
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
