import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Plus,
  Settings,
  Store,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ROLE_LABELS } from "@/constants/roles";
import { requireApprovedOrganisation } from "@/services/owner-service";

export const metadata: Metadata = {
  title: "Owner Dashboard",
};

export default async function OwnerOverviewPage() {
  const ctx = await requireApprovedOrganisation();
  const org = ctx.activeOrganisation!;
  const activeOutlets = ctx.outlets.filter((o) => o.status === "active").length;
  const totalTables = ctx.outlets.reduce(
    (sum, o) => sum + (o.table_count ?? 0),
    0
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {org.name}
            </h1>
            <Badge variant="success">Approved</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your business profile, outlets, operating hours, and team
            access from one command panel.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/business">
              Edit Business
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button asChild size="sm" className="bg-[#E62E4D] text-white hover:bg-[#D12240]">
            <Link href="/dashboard/outlets/new">
              <Plus className="h-4 w-4" />
              Add Outlet
            </Link>
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Outlets</CardDescription>
            <CardTitle className="text-2xl font-mono">
              {ctx.outlets.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {activeOutlets} active across organisation
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Configured Tables</CardDescription>
            <CardTitle className="text-2xl font-mono">{totalTables}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across all registered outlets
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Organisation Type</CardDescription>
            <CardTitle className="text-lg">
              {org.organisation_type === "hotel"
                ? "Hotel / Group"
                : "Restaurant"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Slug: /{org.slug}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Your Access Role</CardDescription>
            <CardTitle className="text-lg">
              {ctx.activeRole ? ROLE_LABELS[ctx.activeRole] : "Owner"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Active outlet: {ctx.activeOutlet?.name ?? "None"}
          </CardContent>
        </Card>
      </div>

      {/* Outlets Quick List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Your Outlets</h2>
          <Link
            href="/dashboard/outlets"
            className="text-xs font-medium text-[#E62E4D] hover:underline"
          >
            Manage all outlets â†’
          </Link>
        </div>

        {ctx.outlets.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No outlets added yet"
            description="Create your first restaurant or hotel dining outlet to configure hours, preferences, and branding."
            action={
              <Button asChild className="bg-[#E62E4D] text-white">
                <Link href="/dashboard/outlets/new">
                  <Plus className="h-4 w-4" />
                  Add First Outlet
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ctx.outlets.map((outlet) => (
              <Link
                key={outlet.id}
                href={`/dashboard/outlets/${outlet.id}`}
                className="group rounded-xl border border-border bg-surface p-5 shadow-2xs transition-all hover:border-[#E62E4D]/40 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold group-hover:text-[#E62E4D]">
                      {outlet.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {outlet.outlet_type || "Restaurant"} Â· {outlet.city || "â€”"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      outlet.status === "active" ? "success" : "secondary"
                    }
                  >
                    {outlet.status}
                  </Badge>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                  <span>{outlet.table_count ?? 0} tables</span>
                  <span>Configure â†’</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Quick Links */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/dashboard/business"
          className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <Building2 className="h-5 w-5 text-[#E62E4D]" />
          <div>
            <p className="text-sm font-semibold">Business Profile</p>
            <p className="text-xs text-muted-foreground">
              Logo, address, GST &amp; FSSAI
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/outlets"
          className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <Store className="h-5 w-5 text-[#E62E4D]" />
          <div>
            <p className="text-sm font-semibold">Outlet Operations</p>
            <p className="text-xs text-muted-foreground">
              Hours, tax &amp; outlet branding
            </p>
          </div>
        </Link>
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 hover:border-[#E62E4D]/40"
        >
          <Users className="h-5 w-5 text-[#E62E4D]" />
          <div>
            <p className="text-sm font-semibold">Team &amp; Settings</p>
            <p className="text-xs text-muted-foreground">
              View members &amp; invite staff
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
