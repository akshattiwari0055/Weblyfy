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
          className="mx-auto flex w-max min-w-0 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F8FAFC] p-1.5 sm:w-fit sm:max-w-full sm:flex-wrap sm:justify-center"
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
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60 cursor-pointer",
                isSelected
                  ? "bg-[#E62E4D] text-white shadow-sm"
                  : "text-[#64748B] hover:bg-white hover:text-[#111827]"
              )}
            >
              <TabIcon
                className={cn(
                  "h-3.5 w-3.5",
                  isSelected ? "text-white" : "text-[#94A3B8]"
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
        className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E62E4D]/60 sm:rounded-3xl sm:p-10"
      >
        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 sm:p-5">
                {/* Minimal window chrome */}
                <div className="flex flex-col items-start gap-2 border-b border-[#E5E7EB] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 max-w-full items-center gap-2.5">
                    <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
                      <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
                      <span className="h-2 w-2 rounded-full bg-[#CBD5E1]" />
                      <span className="h-2 w-2 rounded-full bg-[#E62E4D]" />
                    </div>
                    <span className="truncate text-xs font-semibold text-[#111827]">
                      {activeTab.previewHeader}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#E62E4D]/25 bg-[#FFF1F3] px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#E62E4D]">
                    {activeTab.previewTag}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {activeTab.previewRows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2.5 text-xs transition-colors duration-200 hover:border-[#E62E4D]/30 sm:gap-3 sm:px-4 sm:py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#111827]">
                          {row.label}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums">
                          {row.value}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-[#E62E4D]/20 bg-[#FFF1F3] px-2.5 py-1 text-[11px] font-medium text-[#E62E4D]">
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
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E62E4D]/25 bg-[#FFF1F3] text-[#E62E4D]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-2.5">
              <h3 className="text-2xl font-bold tracking-tight text-[#111827]">
                {activeTab.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#64748B] sm:text-base">
                {activeTab.subtitle}
              </p>
            </div>

            <ul className="space-y-3 border-t border-[#E5E7EB] pt-5">
              {activeTab.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-center gap-3 text-sm text-[#334155]"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#E62E4D]"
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
