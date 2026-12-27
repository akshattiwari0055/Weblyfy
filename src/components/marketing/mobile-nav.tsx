"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  CircleHelp,
  Layers,
  LayoutGrid,
  LogIn,
  Menu,
  Store,
  Workflow,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const NAV_LINKS = [
  {
    href: "#architecture",
    label: "Architecture",
    description: "Multi-tenant & RLS foundation",
    icon: Layers,
  },
  {
    href: "#modules",
    label: "Modules",
    description: "KOT, POS billing & tables",
    icon: LayoutGrid,
  },
  {
    href: "#workflow",
    label: "Workflow",
    description: "Onboarding to live service",
    icon: Workflow,
  },
  {
    href: "#venues",
    label: "Venues",
    description: "Hotels, dining & cafes",
    icon: Store,
  },
  {
    href: "#faq",
    label: "FAQ",
    description: "Security & platform answers",
    icon: CircleHelp,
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
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/80 bg-muted/55 text-foreground/80 shadow-2xs transition-colors hover:border-accent/35 hover:bg-surface hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80 p-0">
        <div className="flex h-16 items-center border-b border-border px-5">
          <SheetTitle className="sr-only">Weblyfy Navigation</SheetTitle>
          <SheetDescription className="sr-only">
            Navigate sections or sign in to Weblyfy.
          </SheetDescription>
          <Link href="/" onClick={() => setOpen(false)}>
            <WeblyfyLogo size="sm" />
          </Link>
        </div>

        <nav aria-label="Mobile primary" className="flex flex-1 flex-col p-4">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Explore Platform
          </p>
          <div className="space-y-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="group flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-muted/80"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-background text-accent transition-colors group-hover:border-accent/30 group-hover:bg-accent/10">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {link.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {link.description}
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                    aria-hidden="true"
                  />
                </a>
              );
            })}
          </div>

          <div className="mt-auto space-y-2.5 border-t border-border pt-4">
            <Button asChild variant="outline" className="w-full rounded-full">
              <Link href="/login" onClick={() => setOpen(false)}>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in
              </Link>
            </Button>
            <Button
              asChild
              className="w-full rounded-full bg-gradient-to-b from-accent to-[#c81e3a] shadow-[0_6px_18px_-6px_rgba(230,46,77,0.5)] ring-1 ring-inset ring-white/20 dark:from-accent dark:to-rose-500"
            >
              <Link href="/register" onClick={() => setOpen(false)}>
                Create workspace
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
