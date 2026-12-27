import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Layers,
  Store,
  Users,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { SITE_CONFIG } from "@/config/site";
import { getSupabaseEnv } from "@/lib/supabase/env";

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const SECURITY_POINTS = [
  "Organisation-scoped memberships & permissions",
  "Server-verified sessions with Supabase Auth & SSR",
  "Hotel-to-outlet hierarchy ready for POS & KDS",
] as const;

export function AuthShell({ title, description, children }: AuthShellProps) {
  const { isConfigured } = getSupabaseEnv();

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-clip bg-[#0B0B10] text-[#F4F4F6] selection:bg-[#E92750]/30 selection:text-white">
      {/* Subtle architectural grid matching the landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_40%,transparent_100%)]"
      />
      {/* Deep burgundy ambient lighting matching the landing page */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[540px] w-[920px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(159,18,57,0.28)_0%,rgba(76,5,25,0.12)_45%,transparent_72%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-10%] top-20 h-[420px] w-[420px] rounded-full bg-rose-700/15 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-[-8%] h-[360px] w-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(159,18,57,0.18)_0%,transparent_70%)] blur-3xl"
      />

      {/* Main Content Grid */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-10 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-12 xl:gap-16">
        {/* Mobile Compact Brand Header */}
        <div className="mb-6 flex items-center lg:hidden">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/60"
          >
            <WeblyfyLogo size="sm" inverted />
          </Link>
        </div>

        {/* Left Section: Branding & Organisation Overview (Desktop) */}
        <aside className="hidden lg:col-span-6 lg:flex lg:flex-col lg:justify-center lg:space-y-9 xl:col-span-7">
          {/* Top Brand Row */}
          <div className="flex items-center">
            <Link
              href="/"
              className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/60"
            >
              <WeblyfyLogo showTagline size="md" inverted />
            </Link>
          </div>

          {/* Headline & Description */}
          <div className="max-w-xl space-y-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E92750]">
              {SITE_CONFIG.tagline}
            </p>
            <h2 className="text-4xl font-bold leading-[1.1] tracking-[-0.03em] text-[#F4F4F6] xl:text-[46px]">
              Command every dining room, kitchen, and outlet from{" "}
              <span className="text-[#E92750]">one OS.</span>
            </h2>
            <p className="max-w-[540px] text-[15px] leading-[1.68] text-zinc-400">
              Built for independent restaurants, multi-outlet hotels, and
              hospitality groups. Role-isolated security, real-time floor
              visibility, and unified operations from day one.
            </p>
          </div>

          {/* Organisation Overview Panel */}
          <div className="max-w-[560px] rounded-2xl border border-white/[0.09] bg-[#111118]/90 p-5 shadow-[0_16px_44px_-24px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <Building2
                  className="h-4 w-4 shrink-0 text-[#E92750]"
                  aria-hidden="true"
                />
                <span className="truncate text-sm font-semibold text-[#F4F4F6]">
                  Malabar Hospitality Group
                </span>
              </div>
              <span className="shrink-0 rounded-full border border-[#E92750]/30 bg-[#E92750]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#FB7185]">
                Multi-Outlet Active
              </span>
            </div>

            {/* Metrics */}
            <div className="mt-4 grid grid-cols-3 gap-3 tabular-nums">
              <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#17171F] p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E92750]/20 bg-[#E92750]/10 text-[#FB7185]">
                  <Store className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-zinc-400">Outlets</p>
                  <p className="font-mono text-lg font-semibold leading-tight text-[#F4F4F6]">
                    04
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#17171F] p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-300">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] text-zinc-400">Active Roles</p>
                  <p className="font-mono text-lg font-semibold leading-tight text-[#F4F4F6]">
                    08
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#E92750]/25 bg-[#1B1218] p-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E92750]/25 bg-[#E92750]/15 text-[#FB7185]">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[11px] text-zinc-400">
                    Tenant Isolation
                  </p>
                  <p className="font-mono text-lg font-semibold leading-tight text-[#FB7185]">
                    RLS
                  </p>
                </div>
              </div>
            </div>

            {/* Security & Platform Features */}
            <ul className="mt-4 space-y-2.5 border-t border-white/[0.07] pt-4 text-xs text-zinc-300">
              {SECURITY_POINTS.map((point) => (
                <li key={point} className="flex items-center gap-2.5">
                  <CheckCircle2
                    className="h-3.5 w-3.5 shrink-0 text-[#E92750]"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Right Section: Vertically Centered Authentication Card */}
        <main className="mx-auto flex w-full max-w-[440px] flex-col justify-center lg:col-span-6 lg:mx-0 lg:ml-auto xl:col-span-5">
          {!isConfigured && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Development Setup Required: Supabase Not Configured
                  </p>
                  <p className="leading-relaxed text-amber-200/85">
                    Add{" "}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                    and{" "}
                    <code className="font-mono">
                      NEXT_PUBLIC_SUPABASE_ANON_KEY
                    </code>{" "}
                    to <code className="font-mono">.env.local</code> and restart
                    the dev server to enable live authentication.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="relative overflow-hidden rounded-2xl border border-white/[0.11] bg-[#0F0F15] p-5 shadow-[0_28px_72px_-24px_rgba(0,0,0,0.9)] sm:p-8">
            {/* Subtle burgundy ambient corner accents inside card */}
            <svg
              aria-hidden="true"
              viewBox="0 0 440 560"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                <radialGradient id="card-glow-tr" cx="95%" cy="4%" r="55%">
                  <stop offset="0%" stopColor="#E92750" stopOpacity="0.28" />
                  <stop offset="48%" stopColor="#7F1D3A" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#0F0F15" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="card-glow-bl" cx="6%" cy="98%" r="48%">
                  <stop offset="0%" stopColor="#E92750" stopOpacity="0.24" />
                  <stop offset="50%" stopColor="#6E0C25" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#0F0F15" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="card-edge-tr" x1="100%" y1="0%" x2="50%" y2="25%">
                  <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#0F0F15" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="card-edge-bl" x1="0%" y1="100%" x2="50%" y2="85%">
                  <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#0F0F15" stopOpacity="0" />
                </linearGradient>
              </defs>
              <rect width="440" height="560" fill="url(#card-glow-tr)" />
              <rect width="440" height="560" fill="url(#card-glow-bl)" />
              <path
                d="M285,0 C315,48 370,68 440,104 L440,78 C375,46 330,28 308,0 Z"
                fill="url(#card-edge-tr)"
              />
              <path
                d="M0,518 C65,510 125,532 195,560 L150,560 C95,536 48,524 0,530 Z"
                fill="url(#card-edge-bl)"
              />
            </svg>

            <div className="relative z-10">
              <div className="mb-6">
                <Link
                  href="/"
                  className="mb-5 inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E92750]/60"
                >
                  <WeblyfyLogo showTagline size="sm" inverted />
                </Link>

                <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#F4F4F6] sm:text-[28px]">
                  {title}
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">{description}</p>
                <div
                  aria-hidden="true"
                  className="mt-4 h-[3px] w-10 rounded-full bg-[#E92750]"
                />
              </div>

              {children}
            </div>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] px-4 py-4 text-[11px] text-zinc-400 sm:px-8 sm:text-xs">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <span>© 2026 Weblyfy Technologies.</span>
          <span className="hidden text-zinc-400 md:inline-flex md:items-center md:gap-4">
            <span aria-hidden="true" className="h-3.5 w-px bg-white/[0.12]" />
            <span>SOC2-ready multi-tenant foundation.</span>
          </span>
          <span>
            Need help?{" "}
            <span className="font-medium text-[#E92750]">
              Contact your organisation administrator.
            </span>
          </span>
        </div>
      </footer>
    </div>
  );
}
