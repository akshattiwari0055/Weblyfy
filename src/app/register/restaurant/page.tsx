import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChefHat,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { FaqAccordion, type FaqItem } from "@/components/marketing/faq-accordion";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: "Register Your Restaurant",
  description:
    "Bring your restaurant into the digital era with Weblyfy Restaurant OS.",
};

const BENEFITS = [
  {
    icon: Building2,
    title: "Single Venue or Multi-Outlet Group",
    description:
      "Register an independent restaurant, cafe, cloud kitchen, or a multi-outlet hotel property under one organisation.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Enterprise Security",
    description:
      "Every organisation is verified by our onboarding team and isolated with PostgreSQL Row Level Security.",
  },
  {
    icon: Users,
    title: "Role-Based Team Operations",
    description:
      "Provision scoped access for owners, managers, kitchen staff, waiters, and cashiers from day one.",
  },
];

const FEATURES = [
  "Multi-outlet registration in one unified application",
  "Save progress as a draft and resume any time",
  "Private encrypted document storage with signed URLs",
  "Real-time application status tracking & review updates",
  "Instant owner workspace provisioning upon approval",
  "Responsive desktop, tablet, and mobile onboarding",
];

const STEPS = [
  {
    step: "01",
    title: "Create or sign in to your account",
    description:
      "Authenticate once via email or Google—no duplicate password prompts during onboarding.",
  },
  {
    step: "02",
    title: "Complete business & outlet details",
    description:
      "Add your legal entity, owner contact details, business address, and one or more outlets.",
  },
  {
    step: "03",
    title: "Upload verification documents",
    description:
      "Attach FSSAI, business registration, or optional GST/trade documents securely.",
  },
  {
    step: "04",
    title: "Verification & workspace activation",
    description:
      "Once approved by Weblyfy, your organisation, owner role, and outlets activate automatically.",
  },
];

const FAQS: FaqItem[] = [
  {
    question: "How long does restaurant verification take?",
    answer:
      "Most applications with complete business details and valid documentation are reviewed within 1 business day. You can track live status updates from your applicant dashboard.",
  },
  {
    question: "Can I save my application and finish it later?",
    answer:
      "Yes. You can save your progress as a draft at any step of the onboarding wizard and return to complete it whenever your documents are ready.",
  },
  {
    question: "Can a hotel or restaurant chain register multiple outlets?",
    answer:
      "Yes. Step 4 of the onboarding wizard lets you add as many outlets as your organisation operates, and all approved outlets are provisioned together.",
  },
  {
    question: "Are my uploaded business documents publicly accessible?",
    answer:
      "No. All documents are stored in a private Supabase Storage bucket protected by Row Level Security and accessed exclusively through short-lived signed URLs.",
  },
];

export default function PublicRestaurantRegisterPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <WeblyfyLogo size="md" />
          </Link>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login?next=/onboarding/restaurant">Sign in</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full px-4">
              <Link href="/onboarding/restaurant">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-surface-tint py-16 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-xs font-medium text-muted-foreground">
              <Store className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>Restaurant &amp; Hotel Partner Onboarding</span>
            </div>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Bring your restaurant into the{" "}
              <span className="text-accent">digital era.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Manage orders, menus, tables, staff and customer experiences from
              one powerful platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-full px-8 shadow-xs">
                <Link href="/onboarding/restaurant">
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full px-6"
              >
                <Link href="/login?next=/onboarding/restaurant">
                  Already registered? Sign in
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Why Partner With Weblyfy
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Built for serious hospitality operators
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-border bg-surface p-6 shadow-2xs"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-subtle text-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Overview */}
        <section className="border-y border-border bg-surface-tint py-16 sm:py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                Onboarding Experience
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Structured verification with zero guesswork
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Whether you run a single neighborhood cafe or a 10-outlet hotel
                property, our guided registration collects everything needed for
                fast approval.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {FEATURES.map((feat) => (
                <div
                  key={feat}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-surface p-4 text-xs font-medium text-foreground shadow-2xs"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Simple Onboarding Steps */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                4 Simple Steps
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                From application to live workspace
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl border border-border bg-surface p-6 shadow-2xs"
                >
                  <span className="font-mono text-xs font-semibold text-accent">
                    {s.step}
                  </span>
                  <h3 className="mt-3 text-sm font-semibold text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {s.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-10 text-center">
              <Button asChild size="lg" className="rounded-full px-8">
                <Link href="/onboarding/restaurant">
                  Start Restaurant Application
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-border bg-surface-tint py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Onboarding Questions
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Everything you need to know before starting your application.
              </p>
            </div>
            <div className="mt-8">
              <FaqAccordion items={FAQS} />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ChefHat className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>WEBLYFY Restaurant Operating System</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard/application" className="hover:text-foreground">
              Track Application
            </Link>
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <span>{SITE_CONFIG.tagline}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
