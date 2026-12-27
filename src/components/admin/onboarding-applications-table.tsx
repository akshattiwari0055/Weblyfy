"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, FileCheck2, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  BUSINESS_TYPE_OPTIONS,
  ONBOARDING_STATUS_META,
} from "@/constants/onboarding";
import { cn } from "@/lib/utils/cn";
import type { RestaurantApplication } from "@/types/database";

interface OnboardingApplicationsTableProps {
  applications: RestaurantApplication[];
}

const STATUS_TABS = [
  { id: "all", label: "All" },
  { id: "submitted", label: "Submitted" },
  { id: "under_review", label: "Under Review" },
  { id: "more_info_required", label: "More Info" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
] as const;

export function OnboardingApplicationsTable({
  applications,
}: OnboardingApplicationsTableProps) {
  const [tab, setTab] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      const matchesTab = tab === "all" || a.status === tab;
      const matchesSearch =
        !q ||
        a.display_name.toLowerCase().includes(q) ||
        a.legal_business_name.toLowerCase().includes(q) ||
        a.owner_full_name.toLowerCase().includes(q) ||
        a.owner_email.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [applications, tab, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search business or applicant..."
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((t) => {
            const count =
              t.id === "all"
                ? applications.length
                : applications.filter((a) => a.status === t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  tab === t.id
                    ? "border-accent bg-accent-subtle text-accent"
                    : "border-border bg-surface text-muted-foreground hover:text-foreground"
                )}
              >
                <span>{t.label}</span>
                <span className="font-mono text-[10px] opacity-80">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No matching applications"
          description="Submitted restaurant onboarding applications will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Outlets</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((app) => (
                  <tr
                    key={app.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-foreground">
                        {app.display_name || app.legal_business_name}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {app.legal_business_name}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-foreground">
                        {app.owner_full_name}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {app.owner_email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {BUSINESS_TYPE_OPTIONS.find(
                        (b) => b.value === app.business_type
                      )?.label ?? app.business_type}
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      {app.city || "—"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-foreground">
                      {app.outlet_count}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-muted-foreground">
                      {app.submitted_at
                        ? new Date(app.submitted_at).toLocaleDateString("en-IN")
                        : new Date(app.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          app.status === "approved"
                            ? "success"
                            : app.status === "rejected"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {ONBOARDING_STATUS_META[app.status].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button asChild size="sm" variant="outline" className="h-8">
                        <Link href={`/admin/applications/${app.id}`}>
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
