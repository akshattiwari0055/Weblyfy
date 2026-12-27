import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Building2, CheckCircle2, Layers, ShieldCheck } from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { SITE_CONFIG } from "@/config/site";
import { getSupabaseEnv } from "@/lib/supabase/env";

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  const { isConfigured } = getSupabaseEnv();

  return (
    <div className="min-h-screen w-full bg-background lg:grid lg:grid-cols-12">
      {/* Left Brand & Operations Visual Panel (Desktop) */}
      <aside className="relative hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between border-r border-border bg-surface p-10 xl:col-span-6 xl:p-14">
        <div className="flex items-center justify-between">
          <Link href="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
            <WeblyfyLogo showTagline size="md" />
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Enterprise Hospitality OS
          </span>
        </div>

        <div className="my-auto max-w-lg py-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            {SITE_CONFIG.tagline}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground xl:text-4xl">
            Command every dining room, kitchen, and outlet from one OS.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Built for independent restaurants, multi-outlet hotels, and
            hospitality groups. Role-isolated security, real-time floor
            visibility, and unified operations from day one.
          </p>

          {/* Refined Enterprise Operations Preview Visual */}
          <div className="mt-8 rounded-xl border border-border bg-background/80 p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-accent" aria-hidden="true" />
                <span className="text-xs font-semibold text-foreground">
                  Malabar Hospitality Group
                </span>
              </div>
              <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Multi-Outlet Active
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Outlets
                </p>
                <p className="mt-1 text-lg font-semibold text-foreground">04</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Active Roles
                </p>
                <p className="mt-1 text-lg font-semibold text-foreground">08</p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-3">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Tenant Isolation
                </p>
                <p className="mt-1 text-lg font-semibold text-accent">RLS</p>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>Organisation-scoped memberships &amp; permissions</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Server-verified sessions with Supabase Auth &amp; SSR</span>
              </div>
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Hotel-to-outlet hierarchy ready for POS &amp; KDS</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>© 2026 Weblyfy Technologies</span>
          <span>SOC2-ready multi-tenant foundation</span>
        </div>
      </aside>

      {/* Right Authentication Panel */}
      <main className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12 xl:col-span-6">
        <header className="flex items-center justify-between">
          <div className="lg:hidden">
            <Link href="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
              <WeblyfyLogo size="sm" />
            </Link>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
          </div>
        </header>

        <div className="mx-auto my-auto w-full max-w-[420px] py-8">
          {!isConfigured && (
            <div
              role="status"
              className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Development Setup Required: Supabase Not Configured
                  </p>
                  <p className="leading-relaxed opacity-90">
                    Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
                    <code className="font-mono">.env.local</code> and restart the
                    dev server to enable live authentication.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-6 shadow-xs sm:p-7">
            {children}
          </div>
        </div>

        <footer className="text-center text-xs text-muted-foreground lg:text-left">
          <span>Need help? Contact your organisation administrator.</span>
        </footer>
      </main>
    </div>
  );
}
