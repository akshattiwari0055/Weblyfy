import Link from "next/link";
import {
  ArrowRight,
  Building2,
  ChefHat,
  CheckCircle2,
  Clock,
  Coffee,
  Hotel,
  Layers,
  LayoutGrid,
  MonitorSmartphone,
  Receipt,
  ShieldCheck,
  Store,
  Users,
  Utensils,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { FaqAccordion, type FaqItem } from "@/components/marketing/faq-accordion";
import { FeatureTabs } from "@/components/marketing/feature-tabs";
import { Reveal } from "@/components/marketing/reveal";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";

const VENUE_MARQUEE_1 = [
  { label: "Fine Dining", icon: Utensils },
  { label: "Luxury Hotels", icon: Hotel },
  { label: "Hospitality Groups", icon: Building2 },
  { label: "Cloud Kitchens", icon: ChefHat },
  { label: "Specialty Coffee", icon: Coffee },
  { label: "Cocktail & Wine Bars", icon: Store },
];

const VENUE_MARQUEE_2 = [
  { label: "Resort Dining", icon: Hotel },
  { label: "Artisan Bakeries", icon: Coffee },
  { label: "Food Halls", icon: LayoutGrid },
  { label: "Private Dining & Events", icon: Users },
  { label: "In-Room Dining", icon: Clock },
  { label: "Central Commissaries", icon: Layers },
];

const CORE_PILLARS = [
  {
    icon: Building2,
    eyebrow: "Multi-Tenant Hierarchy",
    title: "Hotels, Groups & Independent Venues",
    description:
      "Model your exact hospitality structure. Independent restaurants run a lean single-venue workspace, while hotel groups oversee multiple dining outlets from one executive login.",
    points: [
      "Unlimited outlets per hotel or group",
      "Instant workspace switching without re-login",
      "Isolated branding, timezones, and staff rosters",
    ],
  },
  {
    icon: ShieldCheck,
    eyebrow: "Zero-Trust Access Control",
    title: "8 Scoped Hospitality Roles",
    description:
      "Every action is governed by PostgreSQL Row Level Security and server-verified sessions. Owners, managers, kitchen teams, and cashiers only access what their role permits.",
    points: [
      "Non-recursive RLS across all tenant tables",
      "Owner, Manager, Kitchen, Waiter & Cashier scopes",
      "Server-enforced organisation approval workflow",
    ],
  },
  {
    icon: Layers,
    eyebrow: "Unified Operations Core",
    title: "Floor, Kitchen & Settlement Ready",
    description:
      "Built as a cohesive operating system rather than stitched-together point tools—designed to power table management, kitchen tickets, and GST-ready POS billing.",
    points: [
      "Real-time table state & turn-time tracking",
      "Station-routed kitchen order tickets (KOT)",
      "Shift-level billing & audit trails",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Structure your organisation",
    description:
      "Register as an independent restaurant or a multi-outlet hotel group. Your workspace is provisioned with isolated tenant boundaries.",
  },
  {
    number: "02",
    title: "Define outlets and staff roles",
    description:
      "Configure dining rooms, bars, or room-service outlets and assign scoped memberships across management and floor staff.",
  },
  {
    number: "03",
    title: "Coordinate live service",
    description:
      "Run synchronized table service, kitchen preparation, and shift settlement across desktop terminals and mobile devices.",
  },
];

const VENUE_FORMATS = [
  {
    title: "Hotel F&B Operations",
    icon: Hotel,
    description:
      "Coordinate all-day dining, specialty venues, rooftop bars, and in-room service under one property.",
  },
  {
    title: "Fine Dining Rooms",
    icon: Utensils,
    description:
      "Align hosts, floor servers, and kitchen stations around coursed pacing and table turnover.",
  },
  {
    title: "Multi-Unit Restaurant Groups",
    icon: Building2,
    description:
      "Standardize permissions and operational visibility across every city and branch.",
  },
  {
    title: "Cafes & All-Day Bistros",
    icon: Coffee,
    description:
      "Balance high-speed counter service with seated dining rooms in a single interface.",
  },
  {
    title: "Commissary & Cloud Kitchens",
    icon: ChefHat,
    description:
      "Route multi-brand preparation queues cleanly with strict station accountability.",
  },
  {
    title: "Counter & Quick Service",
    icon: Receipt,
    description:
      "Keep peak-hour queues moving with fast order entry and reliable shift closeouts.",
  },
  {
    title: "Food Halls & Collectives",
    icon: LayoutGrid,
    description:
      "Support distinct kitchen concepts under shared governance and unified reporting.",
  },
  {
    title: "Banquets & Private Events",
    icon: Users,
    description:
      "Manage dedicated event spaces alongside daily restaurant operations without separate tools.",
  },
];

const OPERATOR_QUOTES = [
  {
    quote:
      "Having our lobby restaurant, rooftop lounge, and poolside grill under one organisation switcher eliminated three separate logins for our F&B directors.",
    name: "Arjun Mehta",
    title: "VP of Food & Beverage, Tajview Hotels, Jaipur",
  },
  {
    quote:
      "Role isolation is where most restaurant tools fall short. With Weblyfy, cashiers, kitchen staff, and managers each work inside a clean, focused boundary.",
    name: "Kavita Deshmukh",
    title: "Managing Partner, Saffron & Stone Hospitality, Mumbai",
  },
  {
    quote:
      "The interface feels calm even during Friday dinner service. New floor staff understand the layout in ten minutes without a manual.",
    name: "Rohan Kulkarni",
    title: "Operations Director, Deccan Spice Collective, Bengaluru",
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How is Weblyfy structured for hotels versus independent restaurants?",
    answer:
      "Every workspace is typed as either a Hotel Group or an Independent Restaurant. Hotels can manage multiple distinct restaurant outlets under one parent organisation, while independent restaurants operate a streamlined single- or multi-branch setup.",
  },
  {
    question: "Can one user belong to multiple organisations?",
    answer:
      "Yes. Weblyfy uses a many-to-many membership model. Owners, regional managers, and consultants can belong to multiple authorised organisations and switch between them from the dashboard header.",
  },
  {
    question: "How does Weblyfy isolate data between different restaurants?",
    answer:
      "All application tables in PostgreSQL enforce non-recursive Row Level Security (RLS) policies, backed by server-verified Supabase Auth sessions. One organisation can never read or mutate another organisation's records.",
  },
  {
    question: "Which staff roles are supported?",
    answer:
      "Weblyfy defines 8 platform and operational roles: Platform Super Admin, Hotel Owner, Restaurant Owner, Restaurant Manager, Kitchen Staff, Waiter, Cashier, and Customer.",
  },
  {
    question: "Is the interface responsive on tablets and phones?",
    answer:
      "Yes. The entire workspace—including authentication, onboarding, and the collapsible dashboard shell—is engineered for desktop monitors, tablets, and mobile screens in both Light and Dark modes.",
  },
];

export default function MarketingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <WeblyfyLogo size="md" />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex"
          >
            <a
              href="#architecture"
              className="transition-colors hover:text-foreground"
            >
              Architecture
            </a>
            <a
              href="#modules"
              className="transition-colors hover:text-foreground"
            >
              Modules
            </a>
            <a
              href="#workflow"
              className="transition-colors hover:text-foreground"
            >
              Workflow
            </a>
            <a
              href="#venues"
              className="transition-colors hover:text-foreground"
            >
              Venues
            </a>
            <a href="#faq" className="transition-colors hover:text-foreground">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full px-4">
              <Link href="/register">Create workspace</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-x-hidden">
        {/* Hero */}
        <section className="border-b border-border bg-surface-tint">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12">
            <Reveal className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-medium text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                <span>{SITE_CONFIG.productName}</span>
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:leading-[1.1]">
                Hospitality software built for{" "}
                <span className="text-accent">multi-outlet scale.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
                {SITE_CONFIG.tagline} Unify restaurant dining rooms, hotel
                outlets, kitchen preparation, and role-based access control on a
                single commercial platform.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-7 shadow-xs transition-transform hover:-translate-y-0.5"
                >
                  <Link href="/register">
                    Start workspace
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full px-6"
                >
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs font-medium text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-accent" />
                  Hotel &amp; Outlet Hierarchy
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                  PostgreSQL RLS
                </span>
                <span className="flex items-center gap-1.5">
                  <MonitorSmartphone className="h-3.5 w-3.5 text-accent" />
                  Desktop &amp; Mobile
                </span>
              </div>
            </Reveal>

            {/* Console Visual */}
            <Reveal delayMs={120} className="lg:col-span-6">
              <div className="rounded-2xl border border-accent/15 bg-gradient-to-br from-accent/10 via-surface to-accent/5 p-5 shadow-sm sm:p-7">
                <div className="animate-float-slow rounded-xl border border-border bg-surface p-5 shadow-sm">
                  <div className="flex items-center justify-between border-b border-border pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      <span className="text-xs font-semibold text-foreground">
                        Malabar Hospitality Group
                      </span>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      VERIFIED
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-lg border border-border bg-muted/40 p-3">
                      <p className="text-[11px] text-muted-foreground">Outlets</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-foreground">
                        04
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/40 p-3">
                      <p className="text-[11px] text-muted-foreground">Roles</p>
                      <p className="mt-1 font-mono text-lg font-semibold text-foreground">
                        08
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/40 p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Isolation
                      </p>
                      <p className="mt-1 font-mono text-lg font-semibold text-accent">
                        RLS
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {[
                      {
                        name: "The Courtyard · Main Dining",
                        meta: "Ground Floor · 14 tables active",
                        status: "Active",
                      },
                      {
                        name: "Neelam Rooftop Lounge",
                        meta: "Floor 12 · 6 staff on shift",
                        status: "Active",
                      },
                      {
                        name: "Banyan Grill & Bar",
                        meta: "Poolside · Pending setup",
                        status: "Setup",
                      },
                    ].map((outlet) => (
                      <div
                        key={outlet.name}
                        className="flex items-center justify-between rounded-lg border border-border/80 bg-background px-3.5 py-2.5 text-xs transition-all hover:-translate-y-0.5 hover:border-accent/30"
                      >
                        <div>
                          <p className="font-medium text-foreground">
                            {outlet.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {outlet.meta}
                          </p>
                        </div>
                        <span className="rounded-md bg-accent-subtle px-2 py-0.5 text-[11px] font-medium text-accent">
                          {outlet.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Scrolling Venue Strip */}
        <section className="py-12 sm:py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-center text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Designed across hospitality formats
            </p>
          </div>

          <div className="marquee-track mt-6 space-y-3 overflow-hidden">
            <div className="flex w-max animate-marquee-left gap-3">
              {[...VENUE_MARQUEE_1, ...VENUE_MARQUEE_1].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={`${item.label}-${idx}`}
                    className="inline-flex shrink-0 items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-2xs"
                  >
                    <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex w-max animate-marquee-right gap-3">
              {[...VENUE_MARQUEE_2, ...VENUE_MARQUEE_2].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={`${item.label}-${idx}`}
                    className="inline-flex shrink-0 items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground shadow-2xs"
                  >
                    <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Core Architecture Pillars */}
        <section
          id="architecture"
          className="border-y border-border bg-surface-tint py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Platform Foundation
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Built as an operating system, not a patchwork of tools.
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {CORE_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <Reveal key={pillar.title} delayMs={idx * 90}>
                    <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-7 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-accent/35 hover:shadow-md">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {pillar.eyebrow}
                          </span>
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                        </div>
                        <h3 className="mt-4 text-lg font-semibold text-foreground">
                          {pillar.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {pillar.description}
                        </p>
                      </div>

                      <ul className="mt-6 space-y-2 border-t border-border pt-5">
                        {pillar.points.map((pt) => (
                          <li
                            key={pt}
                            className="flex items-center gap-2 text-xs font-medium text-foreground"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0 text-accent"
                              aria-hidden="true"
                            />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive Module Showcase */}
        <section id="modules" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                System Modules
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Every service surface in one interface
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Inspect how Weblyfy connects kitchen tickets, table state,
                billing, and multi-outlet governance.
              </p>
            </Reveal>

            <Reveal delayMs={100} className="mt-10">
              <FeatureTabs />
            </Reveal>
          </div>
        </section>

        {/* Operational Workflow */}
        <section
          id="workflow"
          className="border-y border-border bg-surface-tint py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Onboarding &amp; Rollout
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Structured setup from day one
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step, idx) => (
                <Reveal key={step.number} delayMs={idx * 90}>
                  <div className="h-full rounded-2xl border border-border bg-surface p-6 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-accent/35">
                    <span className="font-mono text-xs font-semibold text-accent">
                      {step.number}
                    </span>
                    <h3 className="mt-3 text-base font-semibold text-foreground">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Venues Grid */}
        <section id="venues" className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Hospitality Formats
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Built for every dining and service model
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {VENUE_FORMATS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delayMs={(idx % 4) * 60}>
                    <div className="h-full rounded-2xl border border-border bg-surface p-5 shadow-2xs transition-all duration-200 hover:-translate-y-1 hover:border-accent/35 hover:shadow-md">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-sm font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Operator Perspectives */}
        <section className="border-t border-border bg-surface-tint py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Operator Perspectives
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Designed around real hospitality teams
              </h2>
            </Reveal>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {OPERATOR_QUOTES.map((item, idx) => (
                <Reveal key={item.name} delayMs={idx * 90}>
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-2xs">
                    <p className="text-sm leading-relaxed text-foreground">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="mt-6 border-t border-border pt-4">
                      <p className="text-sm font-semibold text-foreground">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.title}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-border py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <Reveal className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Questions &amp; Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Frequently asked questions
              </h2>
            </Reveal>

            <Reveal delayMs={100} className="mt-10">
              <FaqAccordion items={FAQ_ITEMS} />
            </Reveal>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-border bg-surface-tint py-16">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <Reveal>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Ready to unify your restaurant or hotel group?
              </h2>
              <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground">
                Create your Weblyfy workspace in minutes with role-based access
                and multi-outlet governance built in.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 shadow-xs transition-transform hover:-translate-y-0.5"
                >
                  <Link href="/register">
                    Create workspace
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full px-6"
                >
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-12">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="space-y-3">
            <WeblyfyLogo showTagline size="sm" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {SITE_CONFIG.tagline} Enterprise multi-tenant Restaurant Operating
              System for restaurants, hotels, and hospitality chains.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li>
                <a href="#architecture" className="hover:text-foreground">
                  Architecture
                </a>
              </li>
              <li>
                <a href="#modules" className="hover:text-foreground">
                  Modules
                </a>
              </li>
              <li>
                <a href="#workflow" className="hover:text-foreground">
                  Workflow
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-foreground">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Workspace
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/login" className="hover:text-foreground">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-foreground">
                  Create account
                </Link>
              </li>
              <li>
                <Link href="/overview" className="hover:text-foreground">
                  Dashboard overview
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="hover:text-foreground">
                  Organisation onboarding
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Security
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li>PostgreSQL Row Level Security</li>
              <li>8 Hospitality &amp; Admin Roles</li>
              <li>Server-Verified Sessions</li>
              <li>Light &amp; Dark Modes</li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-border px-4 pt-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>© 2026 Weblyfy Technologies. All rights reserved.</span>
          <span>{SITE_CONFIG.tagline}</span>
        </div>
      </footer>
    </div>
  );
}
