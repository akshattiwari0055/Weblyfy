import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Building2,
  CreditCard,
  FileClock,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { BarChartCard, DistributionCard } from "@/components/admin/admin-charts";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import {
  DEMO_ANALYTICS_SERIES,
  DEMO_SUBSCRIPTIONS,
} from "@/constants/admin-demo";
import { getAdminOverviewData } from "@/services/admin-service";

export default async function AdminOverviewPage() {
  const data = await getAdminOverviewData();

  const live = data?.liveStats ?? {
    totalRestaurants: 0,
    activeOutlets: 0,
    totalOutlets: 0,
    totalUsers: 0,
    pendingApplications: 0,
  };

  const demo = data?.demoMetrics ?? {
    totalOrders: 0,
    monthlyRecurringRevenueInr: 0,
  };

  const weeklySeries = DEMO_ANALYTICS_SERIES["7d"];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <PageHeader
        title="Platform Overview"
        description="Monitor and manage your Weblyfy hospitality ecosystem."
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live DB + Demo Billing Preview
          </span>
        }
      />

      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Restaurants"
          value={live.totalRestaurants.toLocaleString("en-IN")}
          subtext="Live database count"
          icon={Building2}
          tone="accent"
        />
        <StatCard
          label="Active Outlets"
          value={`${live.activeOutlets} / ${live.totalOutlets}`}
          subtext="Active vs total outlets"
          icon={Store}
          tone="info"
        />
        <StatCard
          label="Total Users"
          value={live.totalUsers.toLocaleString("en-IN")}
          subtext="Registered profiles"
          icon={Users}
          tone="success"
        />
        <StatCard
          label="Pending Applications"
          value={live.pendingApplications.toLocaleString("en-IN")}
          subtext="Awaiting admin review"
          icon={FileClock}
          tone="warning"
        />
        <StatCard
          label="Platform Orders (30d)"
          value={demo.totalOrders.toLocaleString("en-IN")}
          subtext="+14.2% vs prior period"
          icon={ShoppingBag}
          badge="Demo"
          tone="info"
        />
        <StatCard
          label="Monthly Recurring Revenue"
          value={`₹${demo.monthlyRecurringRevenueInr.toLocaleString("en-IN")}`}
          subtext="+8.6% vs prior month"
          icon={CreditCard}
          badge="Demo"
          tone="success"
        />
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BarChartCard
          title="Restaurant Registrations Over Time"
          subtitle="Weekly onboarding velocity"
          badge="Demo Series"
          data={weeklySeries.map((d) => ({
            label: d.label,
            value: d.restaurants,
          }))}
          accentColor="var(--chart-1)"
        />
        <BarChartCard
          title="Orders Across the Platform"
          subtitle="Daily order volume (7-day window)"
          badge="Demo Series"
          data={weeklySeries.map((d) => ({ label: d.label, value: d.orders }))}
          accentColor="var(--chart-2)"
        />
        <BarChartCard
          title="Revenue Trends (INR)"
          subtitle="Gross platform transaction volume"
          badge="Demo Series"
          data={weeklySeries.map((d) => ({
            label: d.label,
            value: d.revenueInr,
          }))}
          formatValue={(v) => `₹${v.toLocaleString("en-IN")}`}
          accentColor="var(--chart-3)"
        />
        <DistributionCard
          title="Subscription Distribution"
          subtitle="Active, trial, and expired plans"
          badge="Demo Data"
          items={[
            {
              label: "Active Plans",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Active")
                .length,
              color: "var(--chart-2)",
            },
            {
              label: "Trial Plans",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Trial")
                .length,
              color: "var(--chart-4)",
            },
            {
              label: "Expired",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Expired")
                .length,
              color: "var(--destructive)",
            },
          ]}
        />
      </section>

      {/* Operational Lists */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Registrations */}
        <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-border pb-3.5">
            <h2 className="text-sm font-semibold text-foreground">
              Recent Restaurant Registrations
            </h2>
            <Link
              href="/admin/restaurants"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!data || data.recentOrganisations.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No organisations registered yet.
              </p>
            ) : (
              data.recentOrganisations.map((org) => (
                <div
                  key={org.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {org.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {org.organisation_type === "hotel"
                        ? "Hotel Group"
                        : "Independent Restaurant"}{" "}
                      · {new Date(org.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <Badge
                    variant={
                      org.status === "approved"
                        ? "success"
                        : org.status === "pending"
                        ? "warning"
                        : "destructive"
                    }
                  >
                    {org.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending Applications */}
        <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-border pb-3.5">
            <h2 className="text-sm font-semibold text-foreground">
              Pending Applications
            </h2>
            <Link
              href="/admin/applications"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Review queue <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!data || data.pendingApplications.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                All applications have been reviewed.
              </p>
            ) : (
              data.pendingApplications.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {app.business_name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {app.applicant_name} · {app.email}
                    </p>
                  </div>
                  <Badge variant="warning">
                    {app.status.replace("_", " ")}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Platform Activity */}
        <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-border pb-3.5">
            <h2 className="text-sm font-semibold text-foreground">
              Recent Platform Activity
            </h2>
            <Link
              href="/admin/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Audit log <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!data || data.recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No audit events recorded yet.
              </p>
            ) : (
              data.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Activity
                      className="h-3.5 w-3.5 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">
                        {log.action}{" "}
                        {log.target_label ? `· ${log.target_label}` : ""}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        by {log.actor_email}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {new Date(log.created_at).toLocaleDateString("en-IN")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top-Performing Restaurants */}
        <div className="rounded-xl border border-border bg-surface p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-border pb-3.5">
            <h2 className="text-sm font-semibold text-foreground">
              Organisations by Outlet Footprint
            </h2>
            <Link
              href="/admin/outlets"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              Outlets <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!data || data.topRestaurants.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No organisations available.
              </p>
            ) : (
              data.topRestaurants.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {r.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {r.type === "hotel" ? "Hotel Group" : "Restaurant"}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-accent tabular-nums">
                    {r.outletCount} outlet{r.outletCount === 1 ? "" : "s"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
