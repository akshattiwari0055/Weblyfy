"use client";

import * as React from "react";
import {
  ArrowRight,
  Check,
  ChefHat,
  Smartphone,
  Sparkles,
  Store,
} from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Button } from "@/components/ui/button";
import { playBubbleClickSound } from "@/lib/utils/ui-sound";

export function GuideWelcomeScreen({
  businessName,
  onGetStarted,
  onExploreOwn,
}: {
  businessName: string;
  onGetStarted: () => void;
  onExploreOwn: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="weblyfy-welcome-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gradient-to-br from-[#F8FAFC] via-white to-[#FFF1F3] dark:from-[#0B0F19] dark:via-[#111827] dark:to-[#1E1420] p-4"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#E62E4D]/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#2563EB]/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-xl rounded-3xl border border-[#E5E7EB] dark:border-[#263244] bg-white/95 dark:bg-[#111827]/95 p-8 sm:p-10 text-center shadow-2xl backdrop-blur space-y-6">
        <div className="flex justify-center">
          <WeblyfyLogo size="md" />
        </div>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF1F3] dark:bg-[#E62E4D]/15 text-[#E62E4D]">
          <Sparkles className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E62E4D]">
            {businessName}
          </p>
          <h1
            id="weblyfy-welcome-title"
            className="text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]"
          >
            Welcome to Weblyfy
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#64748B] dark:text-[#94A3B8]">
            Your business deserves a better digital experience. Let&apos;s get
            everything ready.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center pt-2">
          <Button
            type="button"
            size="lg"
            onClick={onGetStarted}
            className="bg-[#E62E4D] text-white hover:bg-[#d12543] px-7"
          >
            Get Started <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={onExploreOwn}
          >
            Explore on My Own
          </Button>
        </div>

        <p className="text-xs text-[#94A3B8]">
          We&apos;ll guide you through everything, one step at a time.
        </p>
      </div>
    </div>
  );
}

export function GuideExperienceSelector({
  currentMode,
  onSelect,
  onSkip,
}: {
  currentMode: "lite" | "pro";
  onSelect: (mode: "lite" | "pro") => void;
  onSkip: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="weblyfy-exp-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gradient-to-br from-[#F8FAFC] via-white to-[#EEF2FF] dark:from-[#0B0F19] dark:via-[#111827] dark:to-[#182131] p-4"
    >
      <div className="relative w-full max-w-4xl space-y-6 py-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#E62E4D]">
            One Unified Platform
          </p>
          <h1
            id="weblyfy-exp-title"
            className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F8FAFC]"
          >
            How would you like to run your business?
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            You can switch or upgrade anytime inside the same Weblyfy account.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {/* WEBLYFY LITE */}
          <div className="flex flex-col justify-between rounded-3xl border-2 border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 shadow-lg transition hover:border-[#E62E4D]/60">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F3] dark:bg-[#E62E4D]/15 text-[#E62E4D]">
                  <Smartphone className="h-6 w-6" />
                </div>
                {currentMode === "lite" && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Active Mode
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                  WEBLYFY LITE
                </h2>
                <p className="text-xs text-[#64748B]">
                  For small shops, cafés, bakeries, salons, and local services.
                </p>
              </div>
              <ul className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                {[
                  "Digital business card & QR code",
                  "Product & service catalogue",
                  "Customer orders & appointment bookings",
                  "Simple mobile-first business dashboard",
                  "Easy customer history & alerts",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              onClick={() => {
                playBubbleClickSound();
                onSelect("lite");
              }}
              className="mt-6 w-full bg-[#E62E4D] text-white hover:bg-[#d12543]"
            >
              <Store className="mr-2 h-4 w-4" /> Choose Lite
            </Button>
          </div>

          {/* WEBLYFY PRO */}
          <div className="flex flex-col justify-between rounded-3xl border-2 border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 shadow-lg transition hover:border-[#2563EB]/60">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB]">
                  <ChefHat className="h-6 w-6" />
                </div>
                {currentMode === "pro" && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Active Mode
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                  WEBLYFY PRO
                </h2>
                <p className="text-xs text-[#64748B]">
                  For restaurants, hotels, and multi-outlet hospitality teams.
                </p>
              </div>
              <ul className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                {[
                  "Table & interactive floor management",
                  "Live Kitchen Display System (KDS)",
                  "POS terminal & GST billing",
                  "Staff roles, shifts & attendance",
                  "Inventory, CRM, loyalty & analytics",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                playBubbleClickSound();
                onSelect("pro");
              }}
              className="mt-6 w-full"
            >
              Explore Pro
            </Button>
          </div>
        </div>

        <div className="text-center">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-[#64748B] hover:underline"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
