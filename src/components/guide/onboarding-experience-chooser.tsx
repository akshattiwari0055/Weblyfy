"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChefHat, Smartphone, Sparkles, Store } from "lucide-react";
import { WeblyfyLogo } from "@/components/branding/weblyfy-logo";
import { Button } from "@/components/ui/button";
import { playBubbleClickSound } from "@/lib/utils/ui-sound";

export function OnboardingExperienceChooser({
  email,
}: {
  email: string;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-8 py-6">
      <div className="text-center space-y-3">
        <div className="flex justify-center">
          <WeblyfyLogo size="md" />
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] px-3 py-1 text-xs font-semibold text-[#E62E4D]">
          <Sparkles className="h-3.5 w-3.5" />
          Signed in as {email}
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F8FAFC]">
          How would you like to run your business?
        </h1>
        <p className="mx-auto max-w-xl text-sm text-[#64748B] dark:text-[#94A3B8]">
          Choose the Weblyfy experience built for your business size. Both run on
          one unified platform and you can upgrade anytime.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* WEBLYFY LITE */}
        <div className="flex flex-col justify-between rounded-3xl border-2 border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 sm:p-7 shadow-sm transition hover:border-[#E62E4D]/60">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F3] dark:bg-[#E62E4D]/15 text-[#E62E4D]">
                <Smartphone className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-[#FFF1F3] dark:bg-[#E62E4D]/15 px-3 py-1 text-[11px] font-semibold text-[#E62E4D]">
                Quick Setup • 2 mins
              </span>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                Weblyfy Lite
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                For cafés, bakeries, salons, grocery shops, repair shops, and local
                businesses.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
              {[
                "Digital business card & /b/ storefront",
                "Printable shop QR code & posters",
                "Product & service catalogue",
                "Customer pickup/delivery orders & bookings",
                "Simple mobile-first owner dashboard",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <Button
            asChild
            size="lg"
            onClick={() => playBubbleClickSound()}
            className="mt-6 w-full bg-[#E62E4D] text-white hover:bg-[#d12543]"
          >
            <Link href="/register/business">
              <Store className="mr-2 h-4 w-4" /> Continue with Lite
            </Link>
          </Button>
        </div>

        {/* WEBLYFY PRO */}
        <div className="flex flex-col justify-between rounded-3xl border-2 border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] p-6 sm:p-7 shadow-sm transition hover:border-[#2563EB]/60">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB]">
                <ChefHat className="h-6 w-6" />
              </div>
              <span className="rounded-full bg-blue-50 dark:bg-blue-950/50 px-3 py-1 text-[11px] font-semibold text-[#2563EB]">
                Full Restaurant OS
              </span>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                Weblyfy Pro
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                For full-service restaurants, hotels, cloud kitchens, and
                multi-outlet chains.
              </p>
            </div>

            <ul className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
              {[
                "Table & interactive floor plan management",
                "Live Kitchen Display System (KDS)",
                "POS terminal, GST billing & split payments",
                "Waiter & staff role management",
                "Inventory, CRM, loyalty & AI analytics",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 space-y-2">
            <Button
              asChild
              size="lg"
              variant="outline"
              onClick={() => playBubbleClickSound()}
              className="w-full"
            >
              <Link href="/onboarding/restaurant">Continue with Pro</Link>
            </Button>
            <div className="text-center">
              <Link
                href="/onboarding?mode=pro"
                className="text-[11px] font-medium text-[#64748B] hover:underline"
              >
                Or quick-register an organisation directly
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
