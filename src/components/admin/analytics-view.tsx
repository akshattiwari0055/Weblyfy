"use client";

import * as React from "react";
import { BarChartCard, DistributionCard } from "@/components/admin/admin-charts";
import { cn } from "@/lib/utils/cn";
import {
  DEMO_ANALYTICS_SERIES,
  DEMO_SUBSCRIPTIONS,
} from "@/constants/admin-demo";

type RangeKey = keyof typeof DEMO_ANALYTICS_SERIES;

const RANGES: { id: RangeKey; label: string }[] = [
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "1y", label: "This year" },
];

interface AnalyticsViewProps {
  liveCounts: {
    restaurants: number;
    outlets: number;
    users: number;
  };
}

export function AnalyticsView({ liveCounts }: AnalyticsViewProps) {
  const [range, setRange] = React.useState<RangeKey>("30d");
  const series = DEMO_ANALYTICS_SERIES[range];

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#263244] bg-[#111827] p-4">
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8]">
          <span>
            Live Restaurants:{" "}
            <strong className="font-mono text-[#F8FAFC]">
              {liveCounts.restaurants}
            </strong>
          </span>
          <span>
            Live Outlets:{" "}
            <strong className="font-mono text-[#F8FAFC]">
              {liveCounts.outlets}
            </strong>
          </span>
          <span>
            Live Users:{" "}
            <strong className="font-mono text-[#F8FAFC]">
              {liveCounts.users}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                range === r.id
                  ? "border-[#60A5FA] bg-[#60A5FA]/15 text-[#60A5FA]"
                  : "border-[#263244] bg-[#0B0F19] text-[#94A3B8] hover:text-[#F8FAFC]"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BarChartCard
          title="Restaurant Growth"
          subtitle={`New organisations (${RANGES.find((r) => r.id === range)?.label})`}
          badge="Demo Series"
          data={series.map((d) => ({ label: d.label, value: d.restaurants }))}
        />
        <BarChartCard
          title="Outlet Expansion"
          subtitle="Projected multi-outlet rollout"
          badge="Demo Series"
          data={series.map((d) => ({
            label: d.label,
            value: d.restaurants * 2,
          }))}
          accentColor="#38BDF8"
        />
        <BarChartCard
          title="User Registrations"
          subtitle="Staff & owner signups"
          badge="Demo Series"
          data={series.map((d) => ({
            label: d.label,
            value: d.restaurants * 4,
          }))}
          accentColor="#818CF8"
        />
        <BarChartCard
          title="Platform Order Volume"
          subtitle="Processed dine-in & takeaway orders"
          badge="Demo Series"
          data={series.map((d) => ({ label: d.label, value: d.orders }))}
        />
        <BarChartCard
          title="Revenue Trends (INR)"
          subtitle="Platform GMV across outlets"
          badge="Demo Series"
          data={series.map((d) => ({ label: d.label, value: d.revenueInr }))}
          formatValue={(v) => `₹${v.toLocaleString("en-IN")}`}
          accentColor="#34D399"
        />
        <DistributionCard
          title="Subscription Breakdown"
          subtitle="Current plan distribution"
          badge="Demo Data"
          items={[
            {
              label: "Enterprise Hotel",
              count: DEMO_SUBSCRIPTIONS.filter(
                (s) => s.plan === "Enterprise Hotel"
              ).length,
              color: "#60A5FA",
            },
            {
              label: "Growth",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.plan === "Growth")
                .length,
              color: "#34D399",
            },
            {
              label: "Starter",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.plan === "Starter")
                .length,
              color: "#F59E0B",
            },
          ]}
        />
      </div>
    </div>
  );
}
