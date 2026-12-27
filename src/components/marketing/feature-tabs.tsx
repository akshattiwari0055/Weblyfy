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
    <div className="space-y-10">
      {/* Pill Tabs */}
      <div
        role="tablist"
        aria-label="Weblyfy OS Key Features"
        className="flex flex-wrap items-center justify-center gap-2.5"
      >
        {FEATURE_TABS.map((tab, idx) => {
          const isSelected = tab.id === activeId;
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
                "rounded-full border px-5 py-2 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
                isSelected
                  ? "border-accent bg-accent text-accent-foreground shadow-xs"
                  : "border-border bg-surface text-foreground hover:border-accent/40 hover:bg-accent-subtle/50"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content Panel */}
      <div
        id={`feature-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`feature-tab-${activeTab.id}`}
        tabIndex={0}
        className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-border bg-surface p-6 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-10 lg:grid-cols-12"
      >
        {/* Left Clean Preview Card */}
        <div className="rounded-xl bg-surface-tint p-5 border border-border/80 lg:col-span-6">
          <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="text-xs font-semibold text-foreground">
                {activeTab.previewHeader}
              </span>
              <span className="rounded-full bg-accent-subtle px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-accent">
                {activeTab.previewTag}
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              {activeTab.previewRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/40 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">{row.label}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.value}
                    </p>
                  </div>
                  <span className="rounded-md bg-surface px-2 py-1 text-[11px] font-medium text-accent border border-border">
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Feature Description */}
        <div className="space-y-5 lg:col-span-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-subtle text-accent">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-semibold tracking-tight text-foreground">
              {activeTab.title}
            </h3>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {activeTab.subtitle}
          </p>

          <ul className="space-y-3 pt-1">
            {activeTab.bullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-center gap-2.5 text-sm text-foreground"
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
