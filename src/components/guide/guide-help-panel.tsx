"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  CalendarCheck,
  HelpCircle,
  Package,
  Play,
  QrCode,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import { FEATURE_GUIDES } from "@/constants/guide-registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function GuideHelpPanel({
  open,
  mode,
  completedStepsCount,
  onClose,
  onStartFullTour,
  onStartFeatureGuide,
}: {
  open: boolean;
  mode: "lite" | "pro";
  completedStepsCount: number;
  onClose: () => void;
  onStartFullTour: () => void;
  onStartFeatureGuide: (guideId: string) => void;
}) {
  const [search, setSearch] = React.useState("");

  if (!open) return null;

  const topics = [
    {
      id: "feature-products",
      title: "Products & Services",
      desc: "Add items, prices, images, and availability toggles.",
      icon: Package,
      available: mode === "lite",
      href: "/dashboard/business-page/catalogue",
    },
    {
      id: "feature-qr",
      title: "QR Codes & Posters",
      desc: "Download PNG/SVG QR codes and print counter posters.",
      icon: QrCode,
      available: true,
      href: mode === "lite" ? "/dashboard/business-page/qr" : "/dashboard/tables/qr",
    },
    {
      id: "feature-orders",
      title: "Orders Management",
      desc: "Accept, prepare, and complete customer orders.",
      icon: ShoppingBag,
      available: mode === "lite",
      href: "/dashboard/lite/orders",
    },
    {
      id: "feature-bookings",
      title: "Appointment Bookings",
      desc: "Confirm slots, reschedule, and manage holidays.",
      icon: CalendarCheck,
      available: mode === "lite",
      href: "/dashboard/lite/bookings",
    },
    {
      id: "feature-settings",
      title: "Business Settings & Hours",
      desc: "Configure address, working hours, delivery fees, and alerts.",
      icon: Settings,
      available: mode === "lite",
      href: "/dashboard/lite/settings",
    },
  ].filter((t) => {
    if (!t.available) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)
    );
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Weblyfy Help Centre"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] dark:border-[#263244] px-5 py-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[#E62E4D]" />
            <h2 className="text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
              How can we help?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close help panel"
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#182131]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Full Guided Tour Card */}
          <div className="rounded-2xl border border-[#E62E4D]/30 bg-gradient-to-br from-[#FFF1F3] to-white dark:from-[#E62E4D]/15 dark:to-[#111827] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E62E4D]">
                <Sparkles className="h-3.5 w-3.5" /> Interactive Product Tour
              </span>
              <span className="text-[11px] font-medium text-[#64748B]">
                {completedStepsCount} steps completed
              </span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Walk through Weblyfy {mode === "lite" ? "Lite" : "Pro"} step-by-step
              with live spotlight guidance.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onClose();
                onStartFullTour();
              }}
              className="w-full bg-[#E62E4D] text-white hover:bg-[#d12543]"
            >
              <Play className="mr-1.5 h-3.5 w-3.5" /> Start Guided Tour
            </Button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tutorials and guides..."
              className="h-9 pl-9 text-xs"
            />
          </div>

          {/* Feature Mini-Guides */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Feature Guides
            </h3>
            {topics.map((t) => {
              const Icon = t.icon;
              const hasGuide = Boolean(FEATURE_GUIDES[t.id]);
              return (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#E5E7EB] dark:border-[#263244] p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-4 w-4 text-[#E62E4D] shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-[#111827] dark:text-[#F8FAFC]">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-[#64748B]">{t.desc}</p>
                    </div>
                  </div>
                  {hasGuide ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px] shrink-0"
                      onClick={() => {
                        onClose();
                        onStartFeatureGuide(t.id);
                      }}
                    >
                      Guide me
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline" className="h-7 text-[11px]">
                      <Link href={t.href} onClick={onClose}>
                        Open
                      </Link>
                    </Button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Links */}
          <div className="space-y-2 border-t border-[#E5E7EB] dark:border-[#263244] pt-4 text-xs">
            <Link
              href={mode === "lite" ? "/dashboard/business-page" : "/dashboard/business"}
              onClick={onClose}
              className="flex items-center gap-2 rounded-lg p-2 hover:bg-[#F8FAFC] dark:hover:bg-[#182131]"
            >
              <Store className="h-4 w-4 text-[#64748B]" /> Business Card &amp; Profile
            </Link>
            <Link
              href={mode === "lite" ? "/dashboard/lite/notifications" : "/dashboard/notifications"}
              onClick={onClose}
              className="flex items-center gap-2 rounded-lg p-2 hover:bg-[#F8FAFC] dark:hover:bg-[#182131]"
            >
              <Bell className="h-4 w-4 text-[#64748B]" /> Notifications &amp; Alerts
            </Link>
            <Link
              href="/dashboard/upgrade"
              onClick={onClose}
              className="flex items-center gap-2 rounded-lg p-2 hover:bg-[#F8FAFC] dark:hover:bg-[#182131]"
            >
              <BookOpen className="h-4 w-4 text-[#64748B]" /> Subscription &amp; Pro Upgrade
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
