"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  CreditCard,
  LayoutGrid,
  LogIn,
  Menu,
  Store,
} from "lucide-react";
import { WeblyfyMark } from "@/components/branding/weblyfy-logo";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  {
    href: "#modules",
    label: "Product",
    description: "KOT, POS billing & live tables",
    icon: LayoutGrid,
  },
  {
    href: "#venues",
    label: "Solutions",
    description: "Hotels, dining & cafes",
    icon: Store,
  },
  {
    href: "#workflow",
    label: "Pricing",
    description: "Rollout & commercial setup",
    icon: CreditCard,
  },
  {
    href: "#faq",
    label: "Resources",
    description: "Security & architecture FAQ",
    icon: BookOpen,
  },
] as const;

export function MobileNav() {
  const [open, setOpen] = React.useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 md:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-80 border-l border-white/[0.1] bg-[#0E0E15] p-0 text-white"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-white/[0.08] px-5 pr-12">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Navigate sections or sign in to your workspace.
          </SheetDescription>
          <WeblyfyMark className="h-7 w-7 rounded-[8px]" />
          <span className="truncate text-sm font-bold tracking-[-0.02em] text-white">
            Malabar Hospitality Group
          </span>
        </div>

        <nav aria-label="Mobile primary" className="flex flex-1 flex-col p-4">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
            Explore Platform
          </p>
          <div className="space-y-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="group flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-white/[0.05]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.03] text-rose-400 transition-colors group-hover:border-rose-500/35 group-hover:bg-rose-500/10">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {link.label}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {link.description}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-rose-400"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </div>

          <div className="mt-auto space-y-2.5 border-t border-white/[0.08] pt-4">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/[0.15] bg-white/[0.04] px-4 text-sm font-medium text-zinc-100 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
            >
              <LogIn className="h-4 w-4 text-zinc-400" aria-hidden="true" />
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#f43f5e] via-[#e62e4d] to-[#9f1239] px-4 text-sm font-semibold text-white shadow-[0_8px_24px_-6px_rgba(230,46,77,0.55)] ring-1 ring-inset ring-white/20 transition-all hover:brightness-110"
            >
              Start Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
