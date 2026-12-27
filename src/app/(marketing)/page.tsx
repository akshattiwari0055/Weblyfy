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
  Quote,
  Receipt,
  ShieldCheck,
  Store,
  Users,
  Utensils,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { FaqAccordion, type FaqItem } from "@/components/marketing/faq-accordion";
import { FeatureTabs } from "@/components/marketing/feature-tabs";
import { HeroShowcase } from "@/components/marketing/hero-showcase";
import { MarketingNavbar } from "@/components/marketing/navbar";
import { Reveal } from "@/components/marketing/reveal";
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
      "Yes. The entire workspace—including authentication, onboarding, and the collapsible dashboard shell—is engineered for desktop monitors, tablets, and mobile screens.",
  },
];

export default function MarketingPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#0B0B10] text-zinc-100 selection:bg-rose-500/30 selection:text-white">
      {/* Header */}
      <MarketingNavbar />

      <main className="relative flex-1 overflow-x-hidden pt-[76px]">
        {/* Hero */}
        <section className="relative border-b border-white/[0.06]">
          {/* Subtle architectural grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_40%,transparent_100%)]"
          />
          {/* Deep burgundy ambient lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 left-1/2 h-[540px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(159,18,57,0.28)_0%,rgba(76,5,25,0.12)_45%,transparent_72%)] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-10%] top-20 h-[420px] w-[420px] rounded-full bg-rose-700/15 blur-[120px]"
          />

          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-14 pt-8 sm:gap-12 sm:px-6 sm:pb-24 sm:pt-14 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pb-24 lg:pt-20">
            {/* Left Column: Left-Aligned Copy */}
            <Reveal className="lg:col-span-6">
              <h1 className="text-[31px] font-bold leading-[1.09] tracking-[-0.03em] text-[#F4F4F6] min-[390px]:text-[36px] sm:text-5xl xl:text-[56px]">
                Hospitality software
                <br />
                built for{" "}
                <span className="text-[#F43F5E]">multi-outlet</span>
                <br />
                <span className="text-[#F43F5E]">scale.</span>
              </h1>

              <p className="mt-5 max-w-lg text-[15px] leading-[1.65] text-zinc-400 sm:mt-6 sm:text-base">
                One platform. Every table. Every order. Unify restaurant dining
                rooms, hotel outlets, kitchen preparation, and role-based access
                control on a single commercial platform.
              </p>

              <div className="mt-7 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <Link
                  href="/register"
                  className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E62E4D] px-6 text-sm font-medium text-white transition-colors hover:bg-[#d42643] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/70 sm:w-auto"
                >
                  <span>Start workspace</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>

                <Link
                  href="/login"
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-white/[0.14] bg-transparent px-6 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60 sm:w-auto"
                >
                  Sign in
                </Link>
              </div>

              {/* Feature Highlights with Subtle Separators */}
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-white/[0.08] pt-5 text-xs font-medium text-zinc-400 sm:mt-10 sm:gap-x-0 sm:pt-6">
                <span className="inline-flex items-center gap-2 sm:border-r sm:border-white/[0.1] sm:pr-4">
                  <Building2
                    className="h-3.5 w-3.5 shrink-0 text-[#F43F5E]"
                    aria-hidden="true"
                  />
                  Hotel &amp; Outlet Hierarchy
                </span>
                <span className="inline-flex items-center gap-2 sm:border-r sm:border-white/[0.1] sm:px-4">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0 text-[#F43F5E]"
                    aria-hidden="true"
                  />
                  PostgreSQL RLS
                </span>
                <span className="inline-flex items-center gap-2 sm:pl-4">
                  <MonitorSmartphone
                    className="h-3.5 w-3.5 shrink-0 text-[#F43F5E]"
                    aria-hidden="true"
                  />
                  Desktop &amp; Mobile
                </span>
              </div>
            </Reveal>

            {/* Right Column: Charcoal Dashboard Showcase */}
            <Reveal delayMs={100} className="lg:col-span-6">
              <HeroShowcase />
            </Reveal>
          </div>
        </section>

        {/* Scrolling Venue Strip with edge fade masks */}
        <section className="relative py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="text-center text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-500">
              Engineered across hospitality formats
            </p>
          </div>

          <div className="relative mt-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#0B0B10] to-transparent sm:w-32"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#0B0B10] to-transparent sm:w-32"
            />

            <div className="marquee-track space-y-3 overflow-hidden">
              <div className="flex w-max animate-marquee-left gap-3">
                {[...VENUE_MARQUEE_1, ...VENUE_MARQUEE_1].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={`${item.label}-${idx}`}
                      className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm font-medium text-zinc-200 backdrop-blur-sm transition-colors hover:border-rose-500/30 hover:bg-white/[0.05]"
                    >
                      <Icon className="h-4 w-4 text-rose-400" aria-hidden="true" />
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
                      className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm font-medium text-zinc-200 backdrop-blur-sm transition-colors hover:border-rose-500/30 hover:bg-white/[0.05]"
                    >
                      <Icon className="h-4 w-4 text-rose-400" aria-hidden="true" />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Core Architecture Pillars */}
        <section
          id="architecture"
          className="relative scroll-mt-24 border-y border-white/[0.06] bg-[#0D0D14] py-14 sm:py-20 lg:py-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-500/35 to-transparent"
          />

          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                Platform Foundation
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Built as an operating system, not a patchwork of tools.
              </h2>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {CORE_PILLARS.map((pillar, idx) => {
                const Icon = pillar.icon;
                return (
                  <Reveal key={pillar.title} delayMs={idx * 80}>
                    <div className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.04] to-white/[0.015] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-rose-500/30 hover:shadow-[0_24px_60px_-24px_rgba(230,46,77,0.28)]">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />

                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                            {pillar.eyebrow}
                          </span>
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400 transition-colors group-hover:bg-rose-500/20">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                        </div>
                        <h3 className="mt-5 text-lg font-semibold tracking-tight text-white">
                          {pillar.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                          {pillar.description}
                        </p>
                      </div>

                      <ul className="mt-7 space-y-2.5 border-t border-white/[0.07] pt-5">
                        {pillar.points.map((pt) => (
                          <li
                            key={pt}
                            className="flex items-center gap-2.5 text-xs font-medium text-zinc-200"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5 shrink-0 text-rose-400"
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
        <section id="modules" className="relative scroll-mt-24 py-14 sm:py-20 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(159,18,57,0.16)_0%,transparent_70%)] blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                System Modules
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Every service surface in one interface
              </h2>
              <p className="mt-3 text-sm text-zinc-400 sm:text-base">
                Inspect how Weblyfy connects kitchen tickets, table state,
                billing, and multi-outlet governance.
              </p>
            </Reveal>

            <Reveal delayMs={100} className="mt-12">
              <FeatureTabs />
            </Reveal>
          </div>
        </section>

        {/* Operational Workflow */}
        <section
          id="workflow"
          className="relative scroll-mt-24 border-y border-white/[0.06] bg-[#0D0D14] py-14 sm:py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                Onboarding &amp; Rollout
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Structured setup from day one
              </h2>
            </Reveal>

            <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {/* Connecting hairline beam on desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-10 right-10 top-10 hidden h-px bg-gradient-to-r from-rose-500/40 via-white/15 to-rose-500/40 md:block"
              />

              {WORKFLOW_STEPS.map((step, idx) => (
                <Reveal key={step.number} delayMs={idx * 80}>
                  <div className="relative h-full rounded-2xl border border-white/[0.08] bg-white/[0.025] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-rose-500/30 hover:bg-white/[0.04]">
                    <span className="inline-flex h-8 items-center rounded-full border border-rose-500/30 bg-[#0B0B10] px-3 font-mono text-xs font-semibold text-rose-400 shadow-[0_0_20px_-6px_rgba(230,46,77,0.5)]">
                      {step.number}
                    </span>
                    <h3 className="mt-5 text-base font-semibold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                      {step.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Venues Grid */}
        <section id="venues" className="scroll-mt-24 py-14 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                Hospitality Formats
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Built for every dining and service model
              </h2>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {VENUE_FORMATS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delayMs={(idx % 4) * 55}>
                    <div className="group h-full rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-200 hover:-translate-y-1 hover:border-rose-500/30 hover:bg-white/[0.045]">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-400 transition-colors group-hover:bg-rose-500/20">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 text-sm font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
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
        <section className="border-t border-white/[0.06] bg-[#0D0D14] py-14 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                Operator Perspectives
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Designed around real hospitality teams
              </h2>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
              {OPERATOR_QUOTES.map((item, idx) => (
                <Reveal key={item.name} delayMs={idx * 80}>
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-white/[0.08] bg-gradient-to-b from-white/[0.035] to-white/[0.01] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <div>
                      <Quote
                        className="h-6 w-6 text-rose-500/50"
                        aria-hidden="true"
                      />
                      <p className="mt-4 text-sm leading-relaxed text-zinc-200">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                    </div>
                    <div className="mt-6 border-t border-white/[0.07] pt-4">
                      <p className="text-sm font-semibold text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-400">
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
        <section id="faq" className="scroll-mt-24 border-t border-white/[0.06] py-14 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <Reveal className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                Questions &amp; Architecture
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Frequently asked questions
              </h2>
            </Reveal>

            <Reveal delayMs={100} className="mt-12">
              <FaqAccordion items={FAQ_ITEMS} variant="dark" />
            </Reveal>
          </div>
        </section>

        {/* Final CTA Banner */}
        <section className="px-4 pb-16 pt-4 sm:px-6 sm:pb-24 sm:pt-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#101017] px-5 py-12 text-center shadow-[0_24px_70px_-30px_rgba(0,0,0,0.85)] sm:rounded-3xl sm:px-12 sm:py-20">
                {/* Subtle architectural grid inside card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_0%,#000_25%,transparent_100%)]"
                />
                {/* Restrained burgundy top sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-28 left-1/2 h-56 w-[560px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(159,18,57,0.28)_0%,rgba(76,5,25,0.08)_50%,transparent_75%)] blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/50 to-transparent"
                />

                <div className="relative mx-auto max-w-2xl">
                  <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-rose-400">
                    <span aria-hidden="true" className="h-px w-5 bg-rose-500/60" />
                    Launch With Weblyfy
                    <span aria-hidden="true" className="h-px w-5 bg-rose-500/60" />
                  </p>

                  <h2 className="mt-5 text-[28px] font-bold leading-[1.14] tracking-[-0.03em] text-[#F4F4F6] sm:text-[42px]">
                    Ready to unify your
                    <br />
                    restaurant or{" "}
                    <span className="text-[#F43F5E]">hotel group?</span>
                  </h2>

                  <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-zinc-400 sm:text-base">
                    Create your workspace in minutes with role-based access and
                    multi-outlet governance built in from day one.
                  </p>

                  <div className="mt-7 flex flex-col items-stretch justify-center gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                    <Link
                      href="/register"
                      className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#E62E4D] px-7 text-sm font-medium text-white transition-colors hover:bg-[#d42643] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/70 sm:w-auto"
                    >
                      <span>Create workspace</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-white/[0.14] bg-white/[0.02] px-6 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/60 sm:w-auto"
                    >
                      Sign in
                    </Link>
                  </div>

                  {/* Subtle bottom trust strip */}
                  <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/[0.07] pt-6 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      Multi-outlet ready
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      PostgreSQL RLS security
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                      Setup in minutes
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-[#08080C] py-12 sm:py-14">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="col-span-2 space-y-4 lg:col-span-1">
            <WeblyfyLogo showTagline size="sm" inverted />
            <p className="text-xs leading-relaxed text-zinc-400">
              {SITE_CONFIG.tagline} Enterprise multi-tenant Restaurant Operating
              System for restaurants, hotels, and hospitality chains.
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-200">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-zinc-400">
              <li>
                <a href="#architecture" className="transition-colors hover:text-white">
                  Architecture
                </a>
              </li>
              <li>
                <a href="#modules" className="transition-colors hover:text-white">
                  Modules
                </a>
              </li>
              <li>
                <a href="#workflow" className="transition-colors hover:text-white">
                  Workflow
                </a>
              </li>
              <li>
                <a href="#faq" className="transition-colors hover:text-white">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-200">
              Workspace
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-zinc-400">
              <li>
                <Link href="/login" className="transition-colors hover:text-white">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/register" className="transition-colors hover:text-white">
                  Create account
                </Link>
              </li>
              <li>
                <Link href="/overview" className="transition-colors hover:text-white">
                  Dashboard overview
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="transition-colors hover:text-white">
                  Organisation onboarding
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-200">
              Security
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-zinc-400">
              <li>PostgreSQL Row Level Security</li>
              <li>8 Hospitality &amp; Admin Roles</li>
              <li>Server-Verified Sessions</li>
              <li>Desktop, Tablet &amp; Mobile</li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-2 border-t border-white/[0.06] px-4 pt-6 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <span>© 2026 Weblyfy Technologies. All rights reserved.</span>
          <span>{SITE_CONFIG.tagline}</span>
        </div>
      </footer>
    </div>
  );
}
