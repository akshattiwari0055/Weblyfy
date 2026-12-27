"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

const ANALYTICS_TABS = [
  { label: "Overview", href: "/dashboard/analytics" },
  { label: "Sales", href: "/dashboard/analytics/sales" },
  { label: "Orders", href: "/dashboard/analytics/orders" },
  { label: "Menu", href: "/dashboard/analytics/menu" },
  { label: "Kitchen", href: "/dashboard/analytics/kitchen" },
  { label: "Staff", href: "/dashboard/analytics/staff" },
  { label: "Customers", href: "/dashboard/analytics/customers" },
  { label: "Inventory", href: "/dashboard/analytics/inventory" },
  { label: "Outlets", href: "/dashboard/analytics/outlets" },
];

export function AnalyticsToolbar({
  csvFilename = "weblyfy-analytics.csv",
  csvRows = [],
}: {
  csvFilename?: string;
  csvRows?: Array<Record<string, string | number>>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const sp = useSearchParams();
  const days = sp.get("days") ?? "30";

  function handleDaysChange(nextDays: string) {
    const params = new URLSearchParams(sp.toString());
    params.set("days", nextDays);
    router.push(`${pathname}?${params.toString()}`);
  }

  function exportCsv() {
    if (csvRows.length === 0) return;
    const headers = Object.keys(csvRows[0]);
    const lines = [
      headers.join(","),
      ...csvRows.map((row) =>
        headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = csvFilename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {ANALYTICS_TABS.map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={`${t.href}?days=${days}`}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#E62E4D] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#64748B] hover:text-[#111827]"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => handleDaysChange(e.target.value)}
            className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827]"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last 12 months</option>
          </select>
          {csvRows.length > 0 && (
            <Button size="sm" variant="outline" onClick={exportCsv}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              CSV
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Print
          </Button>
        </div>
      </div>
    </div>
  );
}
