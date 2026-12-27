"use client";

import * as React from "react";
import {
  Building2,
  ChefHat,
  CheckCircle2,
  LayoutGrid,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface FeatureTab {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  bullets: string[];
  previewTag: string;
  previewHeader: string;
  previewRows: { label: string; value: string; status: string }[];
}

const FEATURE_TABS: FeatureTab[] = [
  {
    id: "kot",
    label: "KOT & Kitchen",
    title: "KOT (Kitchen Order Ticket)",
    subtitle:
      "Send orders directly to the kitchen with real-time digital tickets and instant status updates.",
    icon: ChefHat,
    bullets: [
      "Automatic KOT routing by kitchen station",
      "Track preparation status in real time",
      "Zero missed orders with clear priority tickets",
    ],
    previewTag: "SENT TO KITCHEN",
    previewHeader: "KOT #125 · Table 06 (Dine-in · 3 Guests)",
    previewRows: [
      { label: "2x Paneer Tikka Masala", value: "Main Kitchen", status: "Preparing" },
      { label: "1x Garlic Butter Naan", value: "Tandoor Station", status: "Ready" },
      { label: "3x Masala Nimbu Soda", value: "Beverage Counter", status: "Served" },
    ],
  },
  {
    id: "billing",
    label: "Instant Billing",
    title: "Fast, Accurate POS Billing",
    subtitle:
      "Split bills, apply GST automatically, and settle payments across UPI, cards, and room service.",
    icon: Receipt,
    bullets: [
      "One-click bill generation & thermal print",
      "Split checks by seat or item effortlessly",
      "Complete audit trail tied to cashier shifts",
    ],
    previewTag: "SETTLED",
    previewHeader: "Invoice #INV-4092 · Table 12",
    previewRows: [
      { label: "Subtotal (6 items)", value: "₹2,840.00", status: "Verified" },
      { label: "CGST + SGST (5%)", value: "₹142.00", status: "Auto" },
      { label: "Total Paid (UPI)", value: "₹2,982.00", status: "Closed" },
    ],
  },
  {
    id: "tables",
    label: "Table Management",
    title: "Live Floor & Table Control",
    subtitle:
      "Monitor occupied, reserved, and billing tables across every dining room and patio in real time.",
    icon: LayoutGrid,
    bullets: [
      "Visual floor status updated on every order",
      "Quick table transfers and party merges",
      "Turn-time visibility for hosts & managers",
    ],
    previewTag: "LIVE FLOOR",
    previewHeader: "Main Dining Room · 18 / 24 Tables Active",
    previewRows: [
      { label: "Table 01 · 4 Guests", value: "42 mins", status: "Running" },
      { label: "Table 04 · 2 Guests", value: "18 mins", status: "Billing" },
      { label: "Table 09 · 6 Guests", value: "Reserved 19:30", status: "Upcoming" },
    ],
  },
  {
    id: "multi-outlet",
    label: "Multi-Outlet Core",
    title: "Hotels & Multi-Outlet Groups",
    subtitle:
      "Manage multiple restaurant outlets under one hotel or hospitality organisation with instant switching.",
    icon: Building2,
    bullets: [
      "Switch between outlets without re-logging",
      "Centralised organisation governance & branding",
      "Outlet-level timezone, staff, and menu isolation",
    ],
    previewTag: "ORGANISATION",
    previewHeader: "Malabar Heritage Hotel · 3 Active Outlets",
    previewRows: [
      { label: "The Courtyard All-Day Dining", value: "Ground Floor", status: "Active" },
      { label: "Neelam Rooftop Lounge", value: "Floor 12", status: "Active" },
      { label: "Banyan Grill & Bar", value: "Poolside", status: "Setup" },
    ],
  },
  {
    id: "security",
    label: "Role & Security",
    title: "Enterprise Role-Based Access",
    subtitle:
      "8 hospitality roles enforced by PostgreSQL Row Level Security and server-verified sessions.",
    icon: ShieldCheck,
    bullets: [
      "Strict tenant isolation between organisations",
      "Owner, Manager, Kitchen, Waiter & Cashier scopes",
      "Non-recursive RLS with server-side verification",
    ],
    previewTag: "RLS ENFORCED",
    previewHeader: "Access Control Matrix · 8 Roles",
    previewRows: [
      { label: "Hotel / Restaurant Owner", value: "Full Org Control", status: "Verified" },
      { label: "Restaurant Manager", value: "Outlet & Staff", status: "Verified" },
      { label: "Kitchen / Waiter / Cashier", value: "Scoped Ops", status: "Verified" },
    ],
  },
];

export function FeatureTabs() {
  const [activeId, setActiveId] = React.useState<string>(FEATURE_TABS[0].id);
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const activeTab =
    FEATURE_TABS.find((t) => t.id === activeId) ?? FEATURE_TABS[0];
  const Icon = activeTab.icon;

  function handleKeyDown(e: React.KeyboardEvent, idx: number) {
    let nextIdx = idx;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % FEATURE_TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + FEATURE_TABS.length) % FEATURE_TABS.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = FEATURE_TABS.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    const nextTab = FEATURE_TABS[nextIdx];
    setActiveId(nextTab.id);
    tabRefs.current[nextIdx]?.focus();
  }

  return (
    <div className="space-y-8">
      {/* Pill Tabs — horizontally scrollable single strip on mobile */}
      <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <div
          role="tablist"
          aria-label="Weblyfy Key Features"
          className="mx-auto flex w-max min-w-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.025] p-1.5 backdrop-blur-md sm:w-fit sm:max-w-full sm:flex-wrap sm:justify-center"
        >
        {FEATURE_TABS.map((tab, idx) => {
          const isSelected = tab.id === activeId;
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              id={`feature-tab-${tab.id}`}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`feature-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 cursor-pointer",
                isSelected
                  ? "bg-gradient-to-b from-[#f43f5e] via-[#e62e4d] to-[#9f1239] text-white shadow-[0_6px_20px_-6px_rgba(230,46,77,0.65),inset_0_1px_0_rgba(255,255,255,0.24)]"
                  : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              )}
            >
              <TabIcon
                className={cn(
                  "h-3.5 w-3.5",
                  isSelected ? "text-white" : "text-zinc-500"
                )}
                aria-hidden="true"
              />
              {tab.label}
            </button>
          );
        })}
        </div>
      </div>

      {/* Tab Content Panel */}
      <div
        id={`feature-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`feature-tab-${activeTab.id}`}
        tabIndex={0}
        className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-b from-[#14141d]/95 to-[#0e0e15]/95 p-4 shadow-[0_32px_90px_-30px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60 sm:rounded-3xl sm:p-10"
      >
        {/* Subtle burgundy ambient light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-rose-700/18 blur-3xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Glass Console Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0B10]/90 p-3.5 sm:p-5">
                {/* Minimal window chrome */}
                <div className="flex flex-col items-start gap-2 border-b border-white/[0.07] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 max-w-full items-center gap-2.5">
                    <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
                      <span className="h-2 w-2 rounded-full bg-white/15" />
                      <span className="h-2 w-2 rounded-full bg-white/15" />
                      <span className="h-2 w-2 rounded-full bg-rose-500/70" />
                    </div>
                    <span className="truncate text-xs font-semibold text-zinc-100">
                      {activeTab.previewHeader}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-rose-300">
                    {activeTab.previewTag}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {activeTab.previewRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 text-xs transition-colors duration-200 hover:border-rose-500/25 hover:bg-white/[0.045] sm:gap-3 sm:px-4 sm:py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-100">
                          {row.label}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
                          {row.value}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-rose-300">
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Feature Description */}
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/25 bg-gradient-to-b from-rose-500/20 to-rose-950/30 text-rose-400 shadow-[0_8px_20px_-8px_rgba(230,46,77,0.45)]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-2xl font-bold tracking-tight text-white">
                {activeTab.title}
              </h3>
              <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
                {activeTab.subtitle}
              </p>
            </div>

            <ul className="space-y-3 border-t border-white/[0.07] pt-5">
              {activeTab.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-center gap-3 text-sm text-zinc-200"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-rose-400"
                    aria-hidden="true"
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
