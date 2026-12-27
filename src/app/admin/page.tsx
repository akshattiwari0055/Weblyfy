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

  const kpis = [
    {
      label: "Total Restaurants",
      value: live.totalRestaurants.toLocaleString("en-IN"),
      subtext: "Live database count",
      icon: Building2,
      isDemo: false,
    },
    {
      label: "Active Outlets",
      value: `${live.activeOutlets} / ${live.totalOutlets}`,
      subtext: "Active vs total outlets",
      icon: Store,
      isDemo: false,
    },
    {
      label: "Total Users",
      value: live.totalUsers.toLocaleString("en-IN"),
      subtext: "Registered profiles",
      icon: Users,
      isDemo: false,
    },
    {
      label: "Pending Applications",
      value: live.pendingApplications.toLocaleString("en-IN"),
      subtext: "Awaiting admin review",
      icon: FileClock,
      isDemo: false,
    },
    {
      label: "Platform Orders (30d)",
      value: demo.totalOrders.toLocaleString("en-IN"),
      subtext: "+14.2% vs prior period",
      icon: ShoppingBag,
      isDemo: true,
    },
    {
      label: "Monthly Recurring Revenue",
      value: `₹${demo.monthlyRecurringRevenueInr.toLocaleString("en-IN")}`,
      subtext: "+8.6% vs prior month",
      icon: CreditCard,
      isDemo: true,
    },
  ];

  const weeklySeries = DEMO_ANALYTICS_SERIES["7d"];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Platform Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor and manage your Weblyfy ecosystem.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live DB + Demo Billing Preview
          </span>
        </div>
      </div>

      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-border bg-surface p-5 shadow-2xs transition-colors hover:border-accent/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {kpi.label}
                </span>
                <div className="flex items-center gap-2">
                  {kpi.isDemo && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      Demo
                    </span>
                  )}
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
              </div>
              <p className="mt-3 font-mono text-2xl font-semibold text-foreground">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{kpi.subtext}</p>
            </div>
          );
        })}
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
        />
        <BarChartCard
          title="Orders Across the Platform"
          subtitle="Daily order volume (7-day window)"
          badge="Demo Series"
          data={weeklySeries.map((d) => ({ label: d.label, value: d.orders }))}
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
              color: "#E62E4D",
            },
            {
              label: "Trial Plans",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Trial")
                .length,
              color: "#F59E0B",
            },
            {
              label: "Expired",
              count: DEMO_SUBSCRIPTIONS.filter((s) => s.status === "Expired")
                .length,
              color: "#94A3B8",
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
              View all <ArrowUpRight className="h-3.5 w-3.5" />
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
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">{org.name}</p>
                    <p className="text-[11px] text-muted-foreground">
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
              Review queue <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {!data || data.pendingApplications.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                All applications have been reviewed.
              </p>
            ) : (
              data.pendingApplications.map((app) => (
                <Link
                  key={app.id}
                  href={`/admin/applications/${app.id}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs transition-colors hover:border-accent/40"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {app.business_name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {app.applicant_name} · {app.email}
                    </p>
                  </div>
                  <Badge variant="warning">{app.status}</Badge>
                </Link>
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
              Audit log <ArrowUpRight className="h-3.5 w-3.5" />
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
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Activity className="h-3.5 w-3.5 shrink-0 text-accent" />
                    <div>
                      <p className="font-medium text-foreground">
                        {log.action}{" "}
                        {log.target_label ? `· ${log.target_label}` : ""}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        by {log.actor_email}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground">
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
              Outlets <ArrowUpRight className="h-3.5 w-3.5" />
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
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-foreground">{r.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {r.type === "hotel" ? "Hotel Group" : "Restaurant"}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-accent">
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
